/**
 * Cross-section of the brain at one anatomical plane.
 * Shape comes from closed surfaces (FreeSurfer pial and white, subcortical meshes) cut live;
 * grey values come from the registered MRI. Nothing is filled that a closed surface does not enclose.
 */
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { describeRegion } from './regions';
import { ScanlineFiller, Segments, buildSlabs, intersect, type SlabIndex, type SliceMesh, type Window2D } from './slice';
import type { Appearance, RegionInfo, SectionStyle } from './state';

export const WHITE_MATTER_ID = 'section:white-matter';
export const WHITE_MATTER: RegionInfo = {
  id: WHITE_MATTER_ID,
  name: 'Inside white surface (white matter and unsegmented deep tissue)',
  group: 'cortex',
  hemisphere: 'midline',
};

const RIBBON = 1;
const WHITE = 2;
const FIRST_STRUCTURE = 3;
const PALETTE_WIDTH = 256;

interface SectionManifest {
  volumeSize: [number, number, number];
  gltfToUvw: number[][];
  parcels: string[];
  structures: string[];
  validation: Record<string, { volume: number }>;
}

interface Layer {
  mesh: SliceMesh;
  code: number;
  slabs: (SlabIndex | undefined)[];
}

export interface SectionPaint {
  appearance: (region: RegionInfo) => Appearance;
  selectedId: string | null;
  highlightIds: readonly string[];
  hoveredId: string | null;
  style: SectionStyle;
}

export interface SliceStats {
  updateMs: number;
  segments: number;
  /** Surfaces left uncapped at this position because their contour did not close. */
  rejected: number;
  textureSize: [number, number];
}

const HOVER = new THREE.Color().setHex(0x5cc8d6, THREE.LinearSRGBColorSpace);
const PARCEL_HUE_STEP = 0.618034;
const STRUCTURE_COLORS: Record<string, number> = {
  thalamus_proper: 0x7a9e82,
  caudate: 0x8296be,
  putamen: 0xb87896,
  pallidum: 0x9682b4,
  hippocampus: 0xd0aa5a,
  amygdala: 0x6ea5a5,
  accumbens_area: 0xbe8264,
  ventraldc: 0xa0a078,
  cerebellum_cortex: 0xb08c82,
  cerebellum_white_matter: 0xe6deCE,
  brain_stem: 0xc4aa8c,
};

export function baseColor(id: string, parcels: string[]): number {
  if (id === WHITE_MATTER_ID) return 0xe8e2d6;
  if (/vent/.test(id) && !id.endsWith('ventraldc')) return 0x46709c;
  if (id.startsWith('sub_cc_')) return 0xd2bfa0;
  const parcel = parcels.indexOf(id);
  if (parcel >= 0) {
    // Same hue for the same parcel on both sides.
    const hue = ((parcel % (parcels.length / 2)) * PARCEL_HUE_STEP) % 1;
    return new THREE.Color().setHSL(hue, 0.22, 0.58, THREE.LinearSRGBColorSpace).getHex(THREE.LinearSRGBColorSpace);
  }
  return STRUCTURE_COLORS[id.replace(/^sub_(left_|right_)?/, '')] ?? 0xaaaaaa;
}

const vertexShader = /* glsl */ `
  out vec2 vUv;
  out vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  precision highp sampler3D;
  uniform sampler2D uCodes;
  uniform sampler2D uPalette;
  uniform sampler3D uIntensity;
  uniform sampler3D uParcel;
  uniform mat4 uToUvw;
  uniform float uTint;
  in vec2 vUv;
  in vec3 vWorld;
  out vec4 outColor;

  void main() {
    int code = int(texture(uCodes, vUv).r * 255.0 + 0.5);
    if (code == 0) discard;
    vec3 uvw = (uToUvw * vec4(vWorld, 1.0)).xyz;
    ivec2 entry = ivec2(code, 0);
    if (code == ${RIBBON}) entry = ivec2(int(texture(uParcel, uvw).r * 255.0 + 0.5), 1);
    vec4 region = texelFetch(uPalette, entry, 0);
    if (region.a < 0.004) discard;
    float highlight = texelFetch(uPalette, entry + ivec2(0, 2), 0).r;
    float grey = texture(uIntensity, uvw).r;
    vec3 tinted = uTint > 0.99 ? region.rgb : region.rgb * min(grey * 1.4, 1.05);
    float tint = max(uTint, highlight * 0.6);
    // Boundary lines come from the raster, so they never appear where nothing is shown.
    vec2 reach = max(1.0 / vec2(textureSize(uCodes, 0)), fwidth(vUv));
    float own = float(code) / 255.0;
    float edge = 0.0;
    edge += abs(texture(uCodes, vUv + vec2(reach.x, 0.0)).r - own);
    edge += abs(texture(uCodes, vUv - vec2(reach.x, 0.0)).r - own);
    edge += abs(texture(uCodes, vUv + vec2(0.0, reach.y)).r - own);
    edge += abs(texture(uCodes, vUv - vec2(0.0, reach.y)).r - own);
    vec3 colour = mix(vec3(grey), tinted, tint);
    if (edge > 0.001) colour = mix(colour, vec3(0.10, 0.09, 0.08), 0.6);
    outColor = vec4(colour, region.a);
  }
`;

async function gunzip(response: Response): Promise<Uint8Array> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  // Some servers decompress transparently; only inflate if the gzip magic is still there.
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export class SectionView {
  readonly group = new THREE.Group();
  stats: SliceStats = { updateMs: 0, segments: 0, rejected: 0, textureSize: [0, 0] };

  private readonly cap: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly palette = new Uint8Array(PALETTE_WIDTH * 4 * 4);
  private readonly paletteTexture: THREE.DataTexture;
  private readonly segments = new Segments();
  private readonly filler = new ScanlineFiller();
  private readonly codeTextures = new Map<string, THREE.DataTexture>();
  private codes: THREE.DataTexture | null = null;
  private view: (Window2D & { axis: number; u: number; v: number; offset: number }) | null = null;
  private lastKey = '';
  private readonly color = new THREE.Color();
  private readonly baseColors = new Map<string, number>();

  private constructor(
    private readonly manifest: SectionManifest,
    private readonly layers: Layer[],
    private readonly parcelVoxels: Uint8Array,
    private readonly textures: THREE.Data3DTexture[],
    private readonly toUvw: THREE.Matrix4,
    /** Model-space (glTF) position of the world origin. */
    private readonly center: THREE.Vector3,
  ) {
    this.paletteTexture = new THREE.DataTexture(this.palette, PALETTE_WIDTH, 4);
    const material = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      uniforms: {
        uCodes: { value: null },
        uPalette: { value: this.paletteTexture },
        uIntensity: { value: textures[0] },
        uParcel: { value: textures[1] },
        uToUvw: { value: toUvw },
        uTint: { value: 1 },
      },
    });
    this.cap = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    this.cap.frustumCulled = false;
    // Before the ghost depth pre-pass, so ghosted cortex behind or in front of the cut blends correctly.
    this.cap.renderOrder = 0.5;
    this.group.add(this.cap);
    this.group.visible = false;
  }

  static async load(path: string, draco: DRACOLoader, center: THREE.Vector3, signal: AbortSignal): Promise<SectionView> {
    const get = async (file: string) => {
      const response = await fetch(path + file, { signal });
      if (!response.ok) throw new Error(`${path + file}: HTTP ${response.status}`);
      return response;
    };
    const [manifest, surfaces, volume] = await Promise.all([
      get('section.json').then((r) => r.json() as Promise<SectionManifest>),
      get('surfaces.glb').then((r) => r.arrayBuffer()),
      get('volume.vol').then(gunzip),
    ]);
    const [x, y, z] = manifest.volumeSize;
    const voxels = x * y * z;
    if (volume.length !== voxels * 2) throw new Error(`Volume is ${volume.length} bytes, expected ${voxels * 2}`);

    const gltf = await new GLTFLoader().setDRACOLoader(draco).parseAsync(surfaces, '');
    const meshes = new Map<string, SliceMesh>();
    gltf.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const geometry = o.geometry as THREE.BufferGeometry;
      meshes.set(o.name, {
        positions: geometry.attributes.position.array as Float32Array,
        indices: geometry.index!.array as Uint32Array,
      });
      geometry.dispose();
    });

    // Later layers overwrite earlier ones: ribbon, then white interior, then structures, smallest last.
    const bySize = [...manifest.structures].sort(
      (a, b) => manifest.validation[b].volume - manifest.validation[a].volume,
    );
    const order: [string, number][] = [
      ['lh_pial', RIBBON],
      ['rh_pial', RIBBON],
      ['lh_white', WHITE],
      ['rh_white', WHITE],
      ...bySize.map((id): [string, number] => [id, FIRST_STRUCTURE + manifest.structures.indexOf(id)]),
    ];
    const layers = order.map(([name, code]) => {
      const mesh = meshes.get(name);
      if (!mesh) throw new Error(`Capping surface missing: ${name}`);
      return { mesh, code, slabs: [] };
    });

    const textures = [THREE.LinearFilter, THREE.NearestFilter].map((filter, i) => {
      const texture = new THREE.Data3DTexture(volume.subarray(i * voxels, (i + 1) * voxels), x, y, z);
      texture.format = THREE.RedFormat;
      texture.minFilter = texture.magFilter = filter;
      texture.unpackAlignment = 1;
      texture.needsUpdate = true;
      return texture;
    });
    const toUvw = new THREE.Matrix4().set(...(manifest.gltfToUvw.flat() as Parameters<THREE.Matrix4['set']>));
    toUvw.multiply(new THREE.Matrix4().makeTranslation(center.x, center.y, center.z));
    return new SectionView(manifest, layers, volume.subarray(voxels), textures, toUvw, center.clone());
  }

  hide(): void {
    this.group.visible = false;
    this.view = null;
  }

  /**
   * Re-cuts only when the plane or resolution changes;
   * visibility, opacity, selection, hover and style only rewrite the palette.
   */
  update(axis: number, offset: number, removedSide: number, bounds: THREE.Box3, resolution: number, paint: SectionPaint): void {
    this.paint(paint);
    this.group.visible = true;
    const key = `${axis}|${offset}|${removedSide}|${resolution}`;
    if (this.view && key === this.lastKey) return;
    this.lastKey = key;
    const started = performance.now();

    const [u, v] = [0, 1, 2].filter((i) => i !== axis);
    const size = bounds.getSize(new THREE.Vector3());
    const scale = resolution / Math.max(size.x, size.y, size.z);
    const width = Math.ceil(size.getComponent(u) * scale);
    const height = Math.ceil(size.getComponent(v) * scale);
    const name = `${axis}:${width}x${height}`;
    let texture = this.codeTextures.get(name);
    if (!texture) {
      texture = new THREE.DataTexture(new Uint8Array(width * height), width, height, THREE.RedFormat);
      texture.unpackAlignment = 1;
      this.codeTextures.set(name, texture);
    }
    this.codes = texture;
    const data = texture.image.data as Uint8Array;
    data.fill(0);

    const plane = offset + this.center.getComponent(axis);
    const view = {
      u0: bounds.min.getComponent(u) + this.center.getComponent(u),
      v0: bounds.min.getComponent(v) + this.center.getComponent(v),
      scale,
      axis,
      u,
      v,
      offset,
    };
    this.view = view;
    let rejected = 0;
    let total = 0;
    for (const layer of this.layers) {
      const slabs = (layer.slabs[axis] ??= buildSlabs(layer.mesh, axis));
      intersect(layer.mesh, slabs, axis, u, v, plane, this.segments);
      total += this.segments.length / 4;
      if (!this.filler.fill(this.segments, view, { width, height, data }, layer.code)) rejected++;
    }
    texture.needsUpdate = true;
    this.cap.material.uniforms.uCodes.value = texture;

    const position = this.cap.geometry.attributes.position as THREE.BufferAttribute;
    // PlaneGeometry vertex order: (0,1) (1,1) (0,0) (1,0) in uv.
    [
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 0],
    ].forEach(([a, b], i) => {
      const corner = [0, 0, 0];
      corner[axis] = offset + removedSide * 0.01;
      corner[u] = bounds.min.getComponent(u) + (a * width) / scale;
      corner[v] = bounds.min.getComponent(v) + (b * height) / scale;
      position.setXYZ(i, corner[0], corner[1], corner[2]);
    });
    position.needsUpdate = true;

    this.stats = { updateMs: performance.now() - started, segments: total, rejected, textureSize: [width, height] };
  }

  /** What the section shows at a world point lying on the cutting plane. */
  sample(point: THREE.Vector3): { id: string; opacity: number } | null {
    const { view, codes } = this;
    if (!view || !codes || !this.group.visible) return null;
    const { width, height, data } = codes.image as { width: number; height: number; data: Uint8Array };
    const x = Math.floor((point.getComponent(view.u) + this.center.getComponent(view.u) - view.u0) * view.scale);
    const y = Math.floor((point.getComponent(view.v) + this.center.getComponent(view.v) - view.v0) * view.scale);
    if (x < 0 || y < 0 || x >= width || y >= height) return null;
    const code = data[y * width + x];
    if (!code) return null;
    let row = 0;
    let index = code;
    let id = code === WHITE ? WHITE_MATTER_ID : this.manifest.structures[code - FIRST_STRUCTURE];
    if (code === RIBBON) {
      const uvw = point.clone().applyMatrix4(this.toUvw);
      const [nx, ny, nz] = this.manifest.volumeSize;
      const i = THREE.MathUtils.clamp(Math.floor(uvw.x * nx), 0, nx - 1);
      const j = THREE.MathUtils.clamp(Math.floor(uvw.y * ny), 0, ny - 1);
      const k = THREE.MathUtils.clamp(Math.floor(uvw.z * nz), 0, nz - 1);
      index = this.parcelVoxels[(k * ny + j) * nx + i];
      row = 1;
      id = this.manifest.parcels[index - 1];
    }
    const opacity = this.palette[(row * PALETTE_WIDTH + index) * 4 + 3] / 255;
    return id && opacity > 0 ? { id, opacity } : null;
  }

  /** Which regions the current cut passes through. */
  contents(): string[] {
    const image = this.codes?.image as { width: number; data: Uint8Array } | undefined;
    if (!image || !this.view) return [];
    const codes = new Set<number>();
    for (let i = 0; i < image.data.length; i += 3) codes.add(image.data[i]);
    codes.delete(0);
    return [...codes].map((code) => {
      if (code === RIBBON) return this.manifest.parcels[0];
      return code === WHITE ? WHITE_MATTER_ID : this.manifest.structures[code - FIRST_STRUCTURE];
    });
  }

  dispose(): void {
    this.cap.geometry.dispose();
    this.cap.material.dispose();
    this.paletteTexture.dispose();
    for (const texture of this.textures) texture.dispose();
    for (const texture of this.codeTextures.values()) texture.dispose();
    this.codeTextures.clear();
  }

  private baseColorOf(id: string): number {
    let value = this.baseColors.get(id);
    if (value === undefined) this.baseColors.set(id, (value = baseColor(id, this.manifest.parcels)));
    return value;
  }

  /** Writes the palette: one colour and opacity per structure and per cortical parcel. */
  private paint({ appearance, selectedId, highlightIds, hoveredId, style }: SectionPaint): void {
    const { parcels, structures } = this.manifest;
    let translucent = false;
    const set = (row: number, index: number, region: RegionInfo) => {
      const { visible, opacity } = appearance(region);
      const selected = region.id === selectedId || highlightIds.includes(region.id);
      const hovered = region.id === hoveredId;
      const color = this.color.setHex(selected ? 0xd8982f : this.baseColorOf(region.id), THREE.LinearSRGBColorSpace);
      if (hovered) color.lerp(HOVER, selected ? 0.3 : 0.65);
      const alpha = visible ? opacity : 0;
      const at = (row * PALETTE_WIDTH + index) * 4;
      // Components are stored as authored sRGB bytes; the shader writes them out unconverted.
      this.palette.set([color.r * 255, color.g * 255, color.b * 255, Math.round(alpha * 255)], at);
      this.palette[at + 2 * PALETTE_WIDTH * 4] = selected || hovered ? 255 : 0;
      if (alpha > 0 && alpha < 1) translucent = true;
    };

    parcels.forEach((id, i) => set(1, i + 1, describeRegion(id)));
    // Ribbon voxels beyond the labelled reach follow the cortex as a whole.
    set(1, 0, { id: '', name: '', group: 'cortex', hemisphere: 'midline' });
    set(0, WHITE, WHITE_MATTER);
    structures.forEach((id, i) => set(0, FIRST_STRUCTURE + i, describeRegion(id)));
    this.paletteTexture.needsUpdate = true;

    const material = this.cap.material;
    if (material.transparent !== translucent) {
      material.transparent = translucent;
      material.needsUpdate = true;
    }
    material.uniforms.uTint.value = style === 'regions' ? 1 : style === 'blend' ? 0.5 : 0;
  }
}
