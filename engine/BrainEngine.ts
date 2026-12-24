/**
 * Framework-agnostic brain renderer. A host (React viewer today, scenario engine later)
 * calls load(), then drives it with setState() and listens with onHover / onSelect.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { acceleratedRaycast, computeBoundsTree, disposeBoundsTree } from 'three-mesh-bvh';
import { NetworkView } from './network';
import { describeRegion } from './regions';
import { SectionView, baseColor, type SliceStats } from './section';
import {
  AXIS_DIRECTION,
  DEFAULT_STATE,
  VOLUMES,
  choosePick,
  clipPlane,
  isolatedVolume,
  solidRegions,
  resolveAppearance,
  type RegionInfo,
  type ViewState,
} from './state';

export interface EngineAssets {
  modelUrl: string;
  /** brain-regions.json: the list of IDs the model is expected to contain. */
  manifestUrl: string;
  /** Folder (with trailing slash) holding the locally hosted Draco decoder. */
  dracoPath: string;
  /** Folder (with trailing slash) with the cross-section assets. Without it, clipping shows surfaces only. */
  sectionPath?: string;
}

export interface LoadReport {
  bytes: number;
  fetchMs: number;
  /** GLB parse + Draco decode, including decoder start-up. */
  decodeMs: number;
  bvhMs: number;
  totalMs: number;
  meshCount: number;
  expectedCount: number;
  missingIds: string[];
  unexpectedIds: string[];
  duplicateIds: string[];
  triangles: number;
  vertices: number;
  /** Bounding-box centre in file coordinates, before centring. */
  sourceCenter: number[];
  dimensions: number[];
}

export interface FrameStats {
  drawCalls: number;
  triangles: number;
}

export interface BenchmarkResult extends FrameStats {
  durationMs: number;
  fps: number;
  medianFrameMs: number;
  p95FrameMs: number;
  /** CPU+GPU cost of one frame, measured with a forced readback (not capped by vsync). */
  syncFrameMs: number;
  width: number;
  height: number;
  pixelRatio: number;
  gpu: string;
}

export type SectionStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface SliceBenchmark {
  frames: number;
  fps: number;
  p95FrameMs: number;
  medianUpdateMs: number;
  p95UpdateMs: number;
  rejected: number;
}

export type ViewDirection = 'default' | 'left' | 'right' | 'anterior' | 'posterior' | 'superior' | 'inferior';

const VIEW_DIRECTIONS: Record<ViewDirection, [number, number, number]> = {
  default: [-0.85, 0.35, -0.6],
  left: [-1, 0, 0],
  right: [1, 0, 0],
  anterior: [0, 0, -1],
  posterior: [0, 0, 1],
  superior: [0, 1, 0.001],
  inferior: [0, -1, -0.001],
};

const IVORY = new THREE.Color(0xe8d0bc);
const IVORY_DEEP = new THREE.Color(0xcf9f8a);
const SELECTED = new THREE.Color(0xb53b1b);
const HOVER = new THREE.Color(0x1295a3);
/** Faded context. Ivory at low opacity would vanish into the light page. */
const GHOST = new THREE.Color(0x4a4f95);

/** Camera orbit in degrees around the model. Azimuth 0 looks from behind, -90 from the left. */
export interface Pose {
  azimuth: number;
  elevation: number;
  /** Distance as a multiple of the fitted distance; 1 when omitted. */
  range?: number;
}

export type Side = 'a' | 'b';

/** Two views of the same model, drawn into two elements lying over the canvas. */
export interface CompareSpec {
  /** A side without a slot is not drawn. */
  slots: Partial<Record<Side, HTMLElement>>;
  marks: Record<Side, { primary: readonly string[]; supporting: readonly string[] }>;
  selectedId: string | null;
  linked: boolean;
}

const SIDES: Side[] = ['a', 'b'];
/** Amber and teal tell the two routines apart. Neither means healthy or damaged. */
const SIDE_COLOR: Record<Side, THREE.Color> = { a: new THREE.Color(0xb53b1b), b: new THREE.Color(0x0f7f8c) };
/** A third colour, so a picked region is not mistaken for either routine. */
const PICKED = new THREE.Color(0x7444c4);
/** The comparison slots are small, so each brain is drawn a little closer. */
const COMPARE_RANGE = 0.84;
/** Muted amber for regions that play a supporting part. */
const SUPPORT = new THREE.Color(0xe39a3c);

interface SidePose {
  direction: THREE.Vector3;
  range: number;
}

export function viewPose(view: ViewDirection): Pose {
  const [x, y, z] = VIEW_DIRECTIONS[view];
  return {
    azimuth: THREE.MathUtils.radToDeg(Math.atan2(x, z)),
    elevation: THREE.MathUtils.radToDeg(Math.asin(y / Math.hypot(x, y, z))),
  };
}

interface Region {
  info: RegionInfo;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  /** Depth-only twin used to draw ghosted surfaces as a single layer. */
  depth: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  opacity: number;
}

/**
 * How enclosed each vertex is, 0 (open or convex) to 1 (deep in a fold), from the surface's own
 * shape. It only tones the colour; no vertex moves. Baked once, so folds read without a render pass.
 */
export function cavity(geometry: THREE.BufferGeometry): Float32Array {
  const p = geometry.attributes.position;
  const index = geometry.index;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const n = geometry.attributes.normal;
  const count = p.count;
  const sum = new Float32Array(count * 3);
  const degree = new Float32Array(count);
  const corners = index ? index.count : count;
  const at = (i: number) => (index ? index.getX(i) : i);
  const each = (visit: (a: number, b: number) => void) => {
    for (let t = 0; t + 2 < corners; t += 3) {
      const a = at(t), b = at(t + 1), c = at(t + 2);
      visit(a, b); visit(b, c); visit(c, a);
    }
  };
  each((a, b) => {
    sum[a * 3] += p.getX(b); sum[a * 3 + 1] += p.getY(b); sum[a * 3 + 2] += p.getZ(b); degree[a]++;
    sum[b * 3] += p.getX(a); sum[b * 3 + 1] += p.getY(a); sum[b * 3 + 2] += p.getZ(a); degree[b]++;
  });
  let value = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const d = degree[i];
    if (!d) continue;
    // Neighbours that sit above the surface, along its normal, mean a hollow.
    const x = sum[i * 3] / d - p.getX(i), y = sum[i * 3 + 1] / d - p.getY(i), z = sum[i * 3 + 2] / d - p.getZ(i);
    value[i] = x * n.getX(i) + y * n.getY(i) + z * n.getZ(i);
  }
  // Spread it over neighbouring vertices, so a whole fold darkens and not one line of it.
  let next = new Float32Array(count);
  const weight = new Float32Array(count);
  for (let pass = 0; pass < 14; pass++) {
    next.set(value);
    weight.fill(1);
    each((a, b) => {
      next[a] += value[b]; weight[a]++;
      next[b] += value[a]; weight[b]++;
    });
    for (let i = 0; i < count; i++) next[i] /= weight[i];
    [value, next] = [next, value];
  }
  for (let i = 0; i < count; i++) value[i] = Math.min(1, Math.max(0, value[i] * 80));
  return value;
}

function addCavity(geometry: THREE.BufferGeometry): void {
  geometry.setAttribute('cavity', new THREE.BufferAttribute(cavity(geometry), 1));
}

/** Shared by every surface material: 1 darkens inner faces, 0 shades them like the outside. */
const insideShade = { value: 1 };

function createSurfaceMaterial(info: RegionInfo): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    color: info.group === 'cortex' ? IVORY : IVORY_DEEP,
    roughness: 0.74,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.12,
  });
  // Surfaces are open shells. Shade their insides darker so a clip never reads as a solid section.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uInside = insideShade;
    shader.vertexShader = `attribute float cavity;\nvarying float vCavity;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n  vCavity = cavity;',
    );
    shader.fragmentShader = `uniform float uInside;\nvarying float vCavity;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.27, 0.21), vCavity);\n  if (!gl_FrontFacing) diffuseColor.rgb *= mix(vec3(1.0), vec3(0.50, 0.40, 0.40), uInside);',
    );
    // Ghosted surfaces get denser toward their silhouette so folds stay readable.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n  #ifndef OPAQUE\n  diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 2.5 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0)));\n  #endif',
    );
  };
  // Cerebellar cortex and white matter share triangles; push white matter back to stop z-fighting.
  if (info.id.endsWith('cerebellum_white_matter')) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = 1;
    material.polygonOffsetUnits = 4;
  }
  return material;
}

export class BrainEngine {
  onHover: (id: string | null, x: number, y: number) => void = () => {};
  /** A drag or pinch on the model has ended. */
  onOrbit: (from: Pose, to: Pose) => void = () => {};
  onSelect: (id: string | null) => void = () => {};
  onFrame: (stats: FrameStats) => void = () => {};
  onSection: (status: SectionStatus, message?: string) => void = () => {};
  onVolumeError: (id: string) => void = () => {};
  /** Region ids the cross-section passes through; empty when there is none. */
  onCut: (ids: string[]) => void = () => {};
  private cutKey = '';
  /** Reconstructed volumes, loaded when a region first stands out; null while loading or after a failure. */
  private readonly volumes = new Map<string, Region['mesh'] | null>();
  /** Called after every rendered frame, for HTML that tracks points on the model. */
  onRender: () => void = () => {};
  /** Stops drawing altogether while true. */
  paused = false;
  /** New connecting lines draw themselves in. Off for reduced motion. */
  animate = true;
  private atlasIds: string[] = [];

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  private readonly controls: OrbitControls;
  private readonly model = new THREE.Group();
  private readonly regions = new Map<string, Region>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly plane = new THREE.Plane();
  private readonly planeOutline: THREE.LineLoop;
  private readonly bounds = new THREE.Box3();
  private readonly resizeObserver: ResizeObserver;
  private readonly abort = new AbortController();
  private state: ViewState = DEFAULT_STATE;
  private clipping = false;
  private hoveredId: string | null = null;
  private pointer: { x: number; y: number } | null = null;
  private press: { x: number; y: number; id: number } | null = null;
  private dirty = true;
  private frame = 0;
  private benchmarking = false;
  private disposed = false;
  private section: SectionView | null = null;
  private sectionStatus: SectionStatus = 'idle';
  private assets: EngineAssets | null = null;
  private readonly coarse: boolean;
  private basePixelRatio = 1;
  private framing = { x: 0, y: 0, zoom: 1 };
  private readonly network = new NetworkView();
  private compare: CompareSpec | null = null;
  private twins: Record<Side, { group: THREE.Group; meshes: Map<string, Region> }> | null = null;
  private readonly sidePose: Record<Side, SidePose> = {
    a: { direction: new THREE.Vector3(-1, 0, 0), range: 1 },
    b: { direction: new THREE.Vector3(-1, 0, 0), range: 1 },
  };
  private activeSide: Side = 'a';
  private slotKey = '';

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    const coarse = window.matchMedia('(pointer: coarse)').matches || container.clientWidth < 700;
    this.coarse = coarse;
    this.basePixelRatio = Math.min(window.devicePixelRatio, coarse ? 1.5 : 2);
    this.renderer.setPixelRatio(this.basePixelRatio);
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.72;
    this.renderer.localClippingEnabled = true;
    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();

    // Lights ride with the camera so every viewing angle is evenly lit.
    // One soft key from the upper left, a weak fill, and a warm edge from behind.
    const key = new THREE.DirectionalLight(0xfff0dd, 2.35);
    key.position.set(-1.8, 1.5, -0.25);
    const fill = new THREE.DirectionalLight(0xc9d4ff, 0.45);
    fill.position.set(1.5, -0.3, 0.6);
    const rim = new THREE.DirectionalLight(0x8fe3ea, 0.75);
    rim.position.set(0.3, 1, -2);
    // A light aims at its target; keeping the target on the camera makes the rim follow the view.
    rim.target.position.set(0, 0, -1);
    this.camera.add(key, fill, rim, rim.target);
    this.scene.add(this.camera, this.model, new THREE.HemisphereLight(0xfff4ea, 0x2b2450, 0.14));

    this.planeOutline = new THREE.LineLoop(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0x0a626e, transparent: true, opacity: 0.35 }),
    );
    this.planeOutline.visible = false;
    this.planeOutline.renderOrder = 3;
    this.scene.add(this.planeOutline, this.network.group);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.screenSpacePanning = true;
    this.controls.addEventListener('change', () => this.invalidate());
    let from = this.getPose();
    this.controls.addEventListener('start', () => { from = this.getPose(); });
    this.controls.addEventListener('end', () => this.onOrbit(from, this.getPose()));

    const { signal } = this.abort;
    // Capture phase: the right side's camera must be in place before OrbitControls reads it.
    const choose = (e: PointerEvent | WheelEvent) => this.activateSide(e.clientX, e.clientY);
    canvas.addEventListener('pointerdown', choose, { signal, capture: true });
    canvas.addEventListener('wheel', choose, { signal, capture: true, passive: true });
    canvas.addEventListener('pointerdown', this.handleDown, { signal });
    canvas.addEventListener('pointermove', this.handleMove, { signal });
    canvas.addEventListener('pointerup', this.handleUp, { signal });
    canvas.addEventListener('pointercancel', () => (this.press = null), { signal });
    canvas.addEventListener('pointerleave', () => ((this.pointer = null), this.setHovered(null)), { signal });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.tick();
  }

  async load(assets: EngineAssets, onProgress: (message: string) => void = () => {}): Promise<LoadReport> {
    const start = performance.now();
    this.assets = assets;
    const draco = new DRACOLoader().setDecoderPath(assets.dracoPath);
    draco.preload();
    try {
      onProgress('Downloading model');
      const get = async (url: string) => {
        const response = await fetch(url, { signal: this.abort.signal });
        if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
        return response;
      };
      const [buffer, manifest] = await Promise.all([
        get(assets.modelUrl).then((r) => r.arrayBuffer()),
        get(assets.manifestUrl).then((r) => r.json() as Promise<{ meshes: { id: string }[] }>),
      ]);
      const fetched = performance.now();

      onProgress('Decoding geometry');
      const gltf = await new GLTFLoader().setDRACOLoader(draco).parseAsync(buffer, '');
      const decoded = performance.now();
      if (this.disposed) throw new DOMException('Engine disposed', 'AbortError');

      onProgress('Preparing picking');
      const meshes: THREE.Mesh[] = [];
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) meshes.push(o);
      });

      const duplicateIds: string[] = [];
      const unidentified: string[] = [];
      let triangles = 0;
      let vertices = 0;
      for (const mesh of meshes) {
        const id = mesh.userData.region_id as unknown;
        if (typeof id !== 'string') {
          unidentified.push(mesh.name);
          mesh.visible = false;
          continue;
        }
        if (this.regions.has(id)) {
          duplicateIds.push(id);
          mesh.visible = false;
          continue;
        }
        const info = describeRegion(id);
        const geometry = mesh.geometry as THREE.BufferGeometry;
        triangles += (geometry.index?.count ?? geometry.attributes.position.count) / 3;
        vertices += geometry.attributes.position.count;
        computeBoundsTree.call(geometry);
        addCavity(geometry);
        (mesh.material as THREE.Material).dispose();
        const surface = mesh as Region['mesh'];
        surface.material = createSurfaceMaterial(info);
        surface.raycast = acceleratedRaycast;

        const depth = new THREE.Mesh(
          geometry,
          new THREE.MeshBasicMaterial({
            colorWrite: false,
            transparent: true,
            side: THREE.DoubleSide,
            forceSinglePass: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
          }),
        );
        depth.visible = false;
        depth.renderOrder = 1;
        depth.raycast = () => {};
        surface.add(depth);
        this.regions.set(id, { info, mesh: surface, depth, opacity: 1 });
      }

      // Centre the whole model with one offset; relative positions are untouched.
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene, true);
      const center = box.getCenter(new THREE.Vector3());
      this.model.position.copy(center).negate();
      this.model.add(gltf.scene);
      this.model.updateMatrixWorld(true);
      this.bounds.copy(box).translate(this.model.position);
      const done = performance.now();

      this.atlasIds = [...this.regions.keys()].filter((id) => id.startsWith('dk_')).sort();
      this.apply();
      this.setView('default');

      const expected = manifest.meshes.map((m) => m.id);
      const expectedSet = new Set(expected);
      return {
        bytes: buffer.byteLength,
        fetchMs: fetched - start,
        decodeMs: decoded - fetched,
        bvhMs: done - decoded,
        totalMs: done - start,
        meshCount: meshes.length,
        expectedCount: expected.length,
        missingIds: expected.filter((id) => !this.regions.has(id)),
        unexpectedIds: [...this.regions.keys()].filter((id) => !expectedSet.has(id)).concat(unidentified),
        duplicateIds,
        triangles,
        vertices,
        sourceCenter: center.toArray(),
        dimensions: box.getSize(new THREE.Vector3()).toArray(),
      };
    } finally {
      draco.dispose();
    }
  }

  getRegions(): RegionInfo[] {
    return [...this.regions.values()].map((r) => r.info);
  }

  setState(state: ViewState): void {
    const { clip, quality, isolatedIds, focus } = this.state;
    this.state = state;
    if (state.quality !== quality) this.applyQuality();
    this.apply();
    if ((state.isolatedIds?.join('|') ?? '') !== (isolatedIds?.join('|') ?? '') || state.focus !== focus) {
      this.frameIsolation(state.isolatedIds);
    }
    // Face the new cut. Moving the slider keeps whatever view the user has chosen.
    if (state.clip.axis && (state.clip.axis !== clip.axis || state.clip.flip !== clip.flip)) this.alignToSlice();
  }

  getPose(): Pose {
    const { x, y, z } = this.camera.position.clone().sub(this.controls.target);
    return {
      azimuth: THREE.MathUtils.radToDeg(Math.atan2(x, z)),
      elevation: THREE.MathUtils.radToDeg(Math.asin(y / Math.hypot(x, y, z))),
      range: Math.hypot(x, y, z) / this.fit().distance,
    };
  }

  /** Places the camera on its orbit at the fitted distance, looking at the model centre. */
  setPose({ azimuth, elevation, range = 1 }: Pose): void {
    const { distance } = this.fit();
    const az = THREE.MathUtils.degToRad(azimuth);
    const el = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(elevation, -89.9, 89.9));
    this.controls.target.set(0, 0, 0);
    this.camera.position
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(distance * range);
    this.camera.lookAt(this.controls.target);
    if (this.state.isolatedIds) this.frameIsolation(this.state.isolatedIds);
    this.invalidate();
  }

  /** Shifts the model on screen (fractions of the canvas) and scales it, without moving the orbit. */
  setFraming(x: number, y: number, zoom: number): void {
    this.framing = { x, y, zoom };
    this.applyFraming();
  }

  /** Moves the camera towards (factor below 1) or away from what it is looking at. */
  dolly(factor: number): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const { minDistance, maxDistance } = this.controls;
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, minDistance, maxDistance));
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
    this.invalidate();
  }

  /** When off, the camera ignores the user so a scripted timeline can drive it. */
  setInteractive(on: boolean): void {
    this.controls.enabled = on;
  }

  /** Screen position, relative to the canvas, of a region's centre. Null when it is not shown. */
  anchor(id: string): { x: number; y: number } | null {
    const region = this.regions.get(id);
    const volume = this.volumes.get(id);
    if (!region || !(region.mesh.visible || volume?.visible)) return null;
    const { geometry } = region.mesh;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const point = region.mesh.localToWorld(geometry.boundingSphere!.center.clone());
    if (this.clipping && this.plane.distanceToPoint(point) < 0) return null;
    point.project(this.camera);
    const { clientWidth, clientHeight } = this.container;
    return { x: ((point.x + 1) / 2) * clientWidth, y: ((1 - point.y) / 2) * clientHeight };
  }

  /** Draws curves between representative parcels; an empty list removes them. `side` picks the hemisphere. */
  setNetwork(links: readonly { from: string; to: string; active: boolean; quiet: boolean }[], side: 'left' | 'right'): void {
    if (!this.regions.size) return;
    const placed = links.flatMap((l) => {
      const from = this.node(l.from, side);
      const to = this.node(l.to, side);
      return from && to ? [{ from, to, active: l.active, quiet: l.quiet }] : [];
    });
    this.network.set(placed, this.container.clientWidth, this.container.clientHeight, performance.now() / 1000);
    this.invalidate();
  }

  /** The point on a parcel's surface nearest the middle of its bounding box. */
  private node(parcel: string, side: 'left' | 'right'): THREE.Vector3 | null {
    const names = side === 'left' ? [`dk_lh_${parcel}`, `sub_left_${parcel}`] : [`dk_rh_${parcel}`, `sub_right_${parcel}`];
    const mesh = [...names, `sub_${parcel}`, parcel].map((id) => this.regions.get(id)?.mesh).find(Boolean);
    if (!mesh) return null;
    const middle = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
    const best = new THREE.Vector3();
    const vertex = new THREE.Vector3();
    let distance = Infinity;
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i += 3) {
      const d = vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).distanceToSquared(middle);
      if (d < distance) {
        distance = d;
        best.copy(vertex);
      }
    }
    return best;
  }

  setCompare(spec: CompareSpec | null): void {
    const before = this.compare;
    this.compare = spec;
    // Momentum or panning would carry from one side's camera to the other's.
    this.controls.enablePan = !spec;
    this.controls.enableDamping = !spec;
    this.slotKey = '';
    if (spec && this.regions.size) {
      this.twins ??= this.createTwins();
      if (!before || (before.linked && !spec.linked)) {
        for (const side of SIDES) this.sidePose[side] = this.currentPose();
      }
      for (const side of SIDES) {
        for (const id of [...spec.marks[side].primary, ...spec.marks[side].supporting]) {
          if (id in VOLUMES && this.regions.has(id) && !this.volumes.has(id)) void this.loadVolume(id);
        }
      }
      this.syncTwins();
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, this.container.clientWidth, this.container.clientHeight);
    }
    this.invalidate();
  }

  private createTwins(): NonNullable<BrainEngine['twins']> {
    const make = () => {
      const group = new THREE.Group();
      const meshes = new Map<string, Region>();
      for (const [id, region] of this.regions) {
        // Geometry is shared with the main model; only the materials are this side's own.
        const mesh: Region['mesh'] = new THREE.Mesh(region.mesh.geometry, createSurfaceMaterial(region.info));
        mesh.userData.region_id = id;
        mesh.matrixAutoUpdate = false;
        mesh.raycast = acceleratedRaycast;
        const depth = new THREE.Mesh(region.mesh.geometry, region.depth.material.clone());
        depth.renderOrder = 1;
        depth.raycast = () => {};
        mesh.add(depth);
        group.add(mesh);
        meshes.set(id, { info: region.info, mesh, depth, opacity: 1 });
      }
      group.visible = false;
      this.scene.add(group);
      return { group, meshes };
    };
    return { a: make(), b: make() };
  }

  /** Writes each side's colours and swaps in closed volumes for the regions it marks. */
  private syncTwins(): void {
    const spec = this.compare;
    if (!spec || !this.twins) return;
    for (const side of SIDES) {
      for (const [id, twin] of this.twins[side].meshes) {
        const primary = spec.marks[side].primary.includes(id);
        const supporting = !primary && spec.marks[side].supporting.includes(id);
        const chosen = spec.selectedId === id;
        const solid = primary || supporting || chosen;
        const source = (solid ? this.volumes.get(id) : null) ?? this.regions.get(id)!.mesh;
        twin.mesh.geometry = twin.depth.geometry = source.geometry;
        source.updateWorldMatrix(true, false);
        twin.mesh.matrix.copy(source.matrixWorld);
        twin.mesh.matrixWorldNeedsUpdate = true;
        const opaque = primary || chosen;
        const material = twin.mesh.material;
        if (material.transparent === opaque) {
          material.transparent = !opaque;
          material.needsUpdate = true;
        }
        twin.opacity = material.opacity = opaque ? 1 : supporting ? 0.6 : 0.14;
        material.depthWrite = opaque;
        material.forceSinglePass = !opaque;
        twin.depth.visible = !opaque;
        twin.mesh.renderOrder = opaque ? 0 : 2;
        material.color.copy(chosen ? PICKED : primary ? SIDE_COLOR[side] : GHOST);
        // Supporting regions take a paler tint of the side's own colour, so A and B stay apart.
        if (supporting && !chosen) material.color.copy(SIDE_COLOR[side]).lerp(GHOST, 0.45);
        material.emissive.copy(SIDE_COLOR[side]);
        material.emissiveIntensity = primary ? 0.1 : 0;
      }
    }
  }

  private currentPose(): SidePose {
    const offset = this.camera.position.clone().sub(this.controls.target);
    return { direction: offset.clone().normalize(), range: offset.length() / this.fit().distance };
  }

  private sideAt(x: number, y: number): Side | null {
    if (!this.compare) return null;
    return (
      SIDES.find((side) => {
        const r = this.compare!.slots[side]?.getBoundingClientRect();
        return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      }) ?? null
    );
  }

  private activateSide(x: number, y: number): void {
    const side = this.sideAt(x, y);
    if (!side || !this.compare || this.compare.linked || side === this.activeSide) return;
    this.sidePose[this.activeSide] = this.currentPose();
    this.activeSide = side;
    const { direction, range } = this.sidePose[side];
    this.controls.target.set(0, 0, 0);
    this.camera.position.copy(direction).multiplyScalar(range * this.fit().distance);
    this.camera.lookAt(this.controls.target);
  }

  /** Runs `draw` with the camera set up for one side, then puts it back. */
  private asSide<T>(side: Side, rect: DOMRect, draw: () => T): T {
    const { camera } = this;
    const position = camera.position.clone();
    const quaternion = camera.quaternion.clone();
    const { aspect, zoom } = camera;
    const follows = this.compare!.linked || side === this.activeSide;
    const { direction, range } = follows ? this.currentPose() : this.sidePose[side];
    camera.aspect = rect.width / Math.max(rect.height, 1);
    camera.zoom = 1;
    camera.clearViewOffset();
    camera.position.copy(direction).multiplyScalar(range * COMPARE_RANGE * this.fit().distance);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    try {
      return draw();
    } finally {
      camera.position.copy(position);
      camera.quaternion.copy(quaternion);
      camera.aspect = aspect;
      camera.zoom = zoom;
      this.applyFraming();
      camera.updateMatrixWorld();
    }
  }

  private render(): void {
    const { compare, twins, renderer } = this;
    if (!compare || !twins) {
      // Markers follow the on-screen scale: camera distance over zoom.
      this.network.scale(this.camera.position.distanceTo(this.controls.target) / this.camera.zoom);
      renderer.render(this.scene, this.camera);
      return;
    }
    const canvas = renderer.domElement.getBoundingClientRect();
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    this.model.visible = false;
    for (const side of SIDES) {
      const rect = compare.slots[side]?.getBoundingClientRect();
      if (!rect?.width || !rect.height) continue;
      const x = rect.left - canvas.left;
      const y = canvas.bottom - rect.bottom;
      renderer.setViewport(x, y, rect.width, rect.height);
      renderer.setScissor(x, y, rect.width, rect.height);
      twins[side].group.visible = true;
      this.asSide(side, rect, () => renderer.render(this.scene, this.camera));
      twins[side].group.visible = false;
    }
    this.model.visible = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvas.width, canvas.height);
    // applyFraming marks the frame dirty while restoring the camera.
    this.dirty = false;
  }

  private applyFraming(): void {
    const { clientWidth: w, clientHeight: h } = this.container;
    if (!w || !h) return;
    this.camera.zoom = this.framing.zoom;
    this.camera.setViewOffset(w, h, -this.framing.x * w, -this.framing.y * h, w, h);
    this.invalidate();
  }

  /** Looks at the cut face from the side that was removed. */
  alignToSlice(): void {
    const { axis, flip } = this.state.clip;
    if (!axis) return;
    const views = { sagittal: ['right', 'left'], coronal: ['anterior', 'posterior'], axial: ['superior', 'inferior'] } as const;
    this.setView(views[axis][flip ? 1 : 0]);
  }

  getSliceStats(): SliceStats | null {
    return this.section && this.clipping ? this.section.stats : null;
  }

  getMemory(): { geometries: number; textures: number; programs: number } {
    return { ...this.renderer.info.memory, programs: this.renderer.info.programs?.length ?? 0 };
  }

  setView(view: ViewDirection): void {
    const { radius, distance } = this.fit();
    // Flush any damping momentum so it cannot nudge the new pose.
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(...VIEW_DIRECTIONS[view]).normalize().multiplyScalar(distance);
    this.controls.minDistance = radius * 0.4;
    this.controls.maxDistance = distance * 3;
    this.controls.update();
    this.controls.enableDamping = true;
    // Keep an isolated region framed when a preset view changes the direction.
    if (this.state.isolatedIds) this.frameIsolation(this.state.isolatedIds);
    this.invalidate();
  }

  /** Frame an isolated region, retaining the camera direction; null restores whole-brain framing. */
  private frameIsolation(ids: readonly string[] | null): void {
    const mesh = ids?.length === 1 ? this.regions.get(ids[0])?.mesh : undefined;
    if (ids && !mesh) return;
    this.model.updateMatrixWorld(true);
    const volume = ids ? this.volumes.get(isolatedVolume(this.state) ?? '') : undefined;
    const box = mesh ? new THREE.Box3().setFromObject(volume ?? mesh, true) : this.bounds.clone();
    if (box.isEmpty()) return;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    // Bounding sphere for a volume, so it stays whole in frame from every angle.
    const radius = volume ? size.length() / 2 : Math.max(size.x, size.y, size.z, 1) * 0.58;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const angle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * this.camera.aspect));
    const distance = radius / Math.sin(angle);
    this.controls.enableDamping = false;
    this.controls.update();
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    if (direction.lengthSq() === 0) direction.set(1, 0, 0);
    this.controls.target.copy(center);
    this.camera.position.copy(center).addScaledVector(direction, distance);
    this.controls.minDistance = radius * 0.4;
    this.controls.maxDistance = distance * 3;
    this.controls.update();
    this.controls.enableDamping = true;
    this.invalidate();
  }
  /** Camera distance at which the whole model fits the current canvas. */
  private fit(): { radius: number; distance: number } {
    const size = this.bounds.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.y, size.z, 1) * 0.58;
    const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const angle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * this.camera.aspect));
    return { radius, distance: radius / Math.sin(angle) };
  }

  /** Nearest pickable region under a client-space point, or null. */
  pick(clientX: number, clientY: number): string | null {
    if (this.compare && this.twins) {
      const side = this.sideAt(clientX, clientY);
      if (!side) return null;
      const slot = this.compare.slots[side]!.getBoundingClientRect();
      const point = new THREE.Vector2(((clientX - slot.left) / slot.width) * 2 - 1, -((clientY - slot.top) / slot.height) * 2 + 1);
      const meshes = [...this.twins[side].meshes.values()];
      return this.asSide(side, slot, () => {
        this.raycaster.setFromCamera(point, this.camera);
        const hits = this.raycaster.intersectObjects(meshes.map((m) => m.mesh), false).map((h) => {
          const id = h.object.userData.region_id as string;
          return { id, opacity: this.twins![side].meshes.get(id)!.opacity };
        });
        return choosePick(hits)?.id ?? null;
      });
    }
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.camera.updateMatrixWorld();
    this.raycaster.setFromCamera(ndc, this.camera);
    const volume = this.volumes.get(isolatedVolume(this.state) ?? '');
    if (volume) return this.raycaster.intersectObject(volume, false).length ? (volume.userData.region_id as string) : null;
    const onPlane = new THREE.Vector3();
    const capped = this.clipping && this.section ? this.raycaster.ray.intersectPlane(this.plane, onPlane) : null;
    const cap = capped ? this.section!.sample(onPlane) : null;
    const meshes = [
      ...[...this.regions.values()].map((r) => r.mesh),
      ...[...this.volumes.values()].filter((v) => v !== null),
    ].filter((m) => m.visible);
    const hits = this.raycaster
      .intersectObjects(meshes, false)
      .filter((h) => !this.clipping || this.plane.distanceToPoint(h.point) >= 0)
      .map((h) => {
        const id = h.object.userData.region_id as string;
        return { id, opacity: this.regions.get(id)!.opacity, distance: h.distance };
      });
    if (cap) {
      hits.push({ ...cap, distance: this.raycaster.ray.origin.distanceTo(onPlane) - 0.05 });
      hits.sort((a, b) => a.distance - b.distance);
    }
    const { isolatedIds } = this.state;
    return choosePick(isolatedIds ? hits.filter((h) => isolatedIds.includes(h.id)) : hits)?.id ?? null;
  }

  /** Sweeps the active slicing plane end to end and back, re-cutting every frame. */
  async benchmarkSlicing(durationMs = 4000): Promise<SliceBenchmark | null> {
    if (!this.state.clip.axis || !this.section) return null;
    this.benchmarking = true;
    const home = this.state;
    const intervals: number[] = [];
    const updates: number[] = [];
    let rejected = 0;
    const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
    let previous = await nextFrame();
    const start = previous;
    while (previous - start < durationMs && !this.disposed) {
      const now = await nextFrame();
      intervals.push(now - previous);
      previous = now;
      const phase = ((now - start) / durationMs) % 1;
      const position = 0.02 + 0.96 * (1 - Math.abs(1 - 2 * phase));
      this.state = { ...home, clip: { ...home.clip, position } };
      this.apply();
      updates.push(this.section.stats.updateMs);
      rejected += this.section.stats.rejected;
      this.renderer.render(this.scene, this.camera);
    }
    this.state = home;
    this.apply();
    this.benchmarking = false;
    const sorted = (a: number[]) => [...a].sort((x, y) => x - y);
    const at = (a: number[], q: number) => sorted(a)[Math.floor(a.length * q)];
    return {
      frames: intervals.length,
      fps: (intervals.length * 1000) / intervals.reduce((a, b) => a + b, 0),
      p95FrameMs: at(intervals, 0.95),
      medianUpdateMs: at(updates, 0.5),
      p95UpdateMs: at(updates, 0.95),
      rejected,
    };
  }

  /** Orbits the camera for `durationMs`, rendering every frame. */
  async benchmark(durationMs = 4000): Promise<BenchmarkResult> {
    this.benchmarking = true;
    const home = this.camera.position.clone();
    const up = new THREE.Vector3(0, 1, 0);
    const intervals: number[] = [];
    const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
    let previous = await nextFrame();
    const start = previous;
    while (previous - start < durationMs && !this.disposed) {
      const now = await nextFrame();
      intervals.push(now - previous);
      previous = now;
      this.camera.position.copy(home).applyAxisAngle(up, ((now - start) / durationMs) * Math.PI * 2);
      this.camera.lookAt(this.controls.target);
      this.render();
    }
    const gl = this.renderer.getContext();
    const pixel = new Uint8Array(4);
    const samples = 30;
    const syncStart = performance.now();
    for (let i = 0; i < samples; i++) {
      this.render();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
    const syncFrameMs = (performance.now() - syncStart) / samples;
    const stats = this.frameStats();
    this.camera.position.copy(home);
    this.benchmarking = false;
    this.invalidate();

    const sorted = [...intervals].sort((a, b) => a - b);
    const total = intervals.reduce((a, b) => a + b, 0);
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      ...stats,
      durationMs: total,
      fps: (intervals.length * 1000) / total,
      medianFrameMs: sorted[Math.floor(sorted.length / 2)],
      p95FrameMs: sorted[Math.floor(sorted.length * 0.95)],
      syncFrameMs,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      pixelRatio: this.renderer.getPixelRatio(),
      gpu: String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)),
    };
  }

  dispose(): void {
    this.disposed = true;
    this.abort.abort();
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    for (const { mesh, depth } of this.regions.values()) {
      disposeBoundsTree.call(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.dispose();
      depth.material.dispose();
    }
    for (const volume of this.volumes.values()) {
      if (!volume) continue;
      disposeBoundsTree.call(volume.geometry);
      volume.geometry.dispose();
      volume.material.dispose();
    }
    this.section?.dispose();
    this.network.dispose();
    for (const side of SIDES) {
      for (const { mesh, depth } of this.twins?.[side].meshes.values() ?? []) {
        mesh.material.dispose();
        depth.material.dispose();
      }
    }
    this.planeOutline.geometry.dispose();
    (this.planeOutline.material as THREE.Material).dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private apply(): void {
    const { state } = this;
    const spec = clipPlane(this.bounds.min.toArray(), this.bounds.max.toArray(), state.clip);
    const volumeId = isolatedVolume(state);
    const solid = new Set(solidRegions(state));
    // A linked scenario can ask for regions before the model has arrived.
    for (const id of solid) if (this.regions.has(id) && !this.volumes.has(id)) void this.loadVolume(id);
    // Clipping pauses over an isolated volume; state.clip is untouched, so it returns on exit.
    this.clipping = spec !== null && this.regions.size > 0 && !volumeId;
    insideShade.value = state.shadeInside || this.clipping ? 1 : 0;
    if (spec) this.plane.set(new THREE.Vector3(...spec.normal), spec.constant);
    const planes = this.clipping ? [this.plane] : null;
    this.updateOutline(spec?.offset);

    for (const region of this.regions.values()) {
      const { visible, opacity } = resolveAppearance(region.info, state);
      const { mesh, depth } = region;
      const material = mesh.material;
      const ghost = opacity < 1;
      const singleLayer = ghost && state.transparencyMode === 'single-layer';
      region.opacity = opacity;
      const volume = this.volumes.get(region.info.id);
      const solidShown = !!volume && solid.has(region.info.id);
      // The open patch stands in only until its volume has loaded.
      mesh.visible = visible && !solidShown;
      depth.visible = singleLayer;
      if (material.transparent !== ghost) {
        material.transparent = ghost;
        material.needsUpdate = true;
      }
      material.opacity = opacity;
      material.depthWrite = !ghost;
      // The pre-pass already fixes which fragment wins, so three's back/front double draw is wasted work.
      material.forceSinglePass = singleLayer;
      mesh.renderOrder = ghost ? 2 : 0;
      material.clippingPlanes = planes;
      depth.material.clippingPlanes = planes;
      this.paint(region);
      if (volume) {
        volume.visible = visible && solidShown;
        // A ghosted volume (a highlight that has since been cleared) is never shown: it is not in the set.
        volume.material.transparent = false;
        this.paint({ info: region.info, mesh: volume });
      }
    }
    this.applySection(spec?.offset);
    this.invalidate();
  }

  private applySection(offset: number | undefined): void {
    const { state } = this;
    const { axis, flip } = state.clip;
    if (!axis || offset === undefined || !this.clipping) {
      this.section?.hide();
      this.reportCut([]);
      return;
    }
    if (!this.section) {
      void this.loadSection();
      return;
    }
    const n = AXIS_DIRECTION[axis].findIndex((v) => v !== 0);
    const direction = AXIS_DIRECTION[axis][n];
    const low = state.quality === 'low' || (state.quality === 'auto' && this.coarse);
    this.section.update(n, offset * direction, direction * (flip ? -1 : 1), this.bounds, low ? 512 : 1024, {
      appearance: (region) => resolveAppearance(region, state),
      selectedId: state.selectedId,
      highlightIds: state.highlightIds,
      hoveredId: this.hoveredId,
      style: state.sectionStyle,
    });
    const shown = state.showSubcortical;
    this.reportCut(this.section.contents().filter((id) => shown || !id.startsWith('sub_')));
  }

  private reportCut(ids: string[]): void {
    const key = ids.sort().join('|');
    if (key === this.cutKey) return;
    this.cutKey = key;
    this.onCut(ids);
  }

  /** Fetches the cross-section assets ahead of the first cut. */
  preloadSection(): void {
    if (this.regions.size) void this.loadSection();
  }

  private async loadSection(): Promise<void> {
    const path = this.assets?.sectionPath;
    if (!path || this.sectionStatus !== 'idle') return;
    this.sectionStatus = 'loading';
    this.onSection('loading');
    const draco = new DRACOLoader().setDecoderPath(this.assets!.dracoPath);
    try {
      const center = this.model.position.clone().negate();
      const section = await SectionView.load(path, draco, center, this.abort.signal);
      if (this.disposed) return section.dispose();
      this.section = section;
      this.scene.add(section.group);
      this.sectionStatus = 'ready';
      this.onSection('ready');
      this.apply();
    } catch (error) {
      if (this.disposed) return;
      this.sectionStatus = 'error';
      this.onSection('error', (error as Error).message);
    } finally {
      draco.dispose();
    }
  }

  private async loadVolume(id: string): Promise<void> {
    this.volumes.set(id, null);
    try {
      const response = await fetch(this.assets!.modelUrl.replace(/[^/]*$/, VOLUMES[id]), { signal: this.abort.signal });
      if (!response.ok) throw new Error(`${id} volume: HTTP ${response.status}`);
      const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
      let mesh: THREE.Mesh | undefined;
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o.userData.region_id === id) mesh = o;
      });
      if (!mesh) throw new Error(`${id} volume: region_id missing`);
      if (this.disposed) return;
      computeBoundsTree.call(mesh.geometry);
      addCavity(mesh.geometry);
      (mesh.material as THREE.Material).dispose();
      const volume = mesh as Region['mesh'];
      volume.material = createSurfaceMaterial(this.regions.get(id)!.info);
      volume.raycast = acceleratedRaycast;
      this.volumes.set(id, volume);
      this.evictVolumes(id);
      // Same file coordinates as brain.glb, so the model's centring offset applies unchanged.
      this.model.add(gltf.scene);
      this.model.updateMatrixWorld(true);
      this.apply();
      this.syncTwins();
      if (isolatedVolume(this.state) === id) this.frameIsolation(this.state.isolatedIds);
    } catch (error) {
      if (this.disposed) return;
      console.error(error);
      this.volumes.delete(id); // a later attempt may succeed
      this.onVolumeError(id);
    }
  }

  /** Keeps every volume in use plus five spares, so browsing many regions cannot grow without bound. */
  private evictVolumes(current: string): void {
    const loaded = [...this.volumes].filter((e): e is [string, Region['mesh']] => e[1] !== null && e[0] !== current && !solidRegions(this.state).includes(e[0]) && !this.compared(e[0]));
    for (const [id, mesh] of loaded.slice(0, Math.max(0, loaded.length - 5))) {
      disposeBoundsTree.call(mesh.geometry);
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.parent?.removeFromParent();
      this.volumes.delete(id);
    }
    this.syncTwins();
  }

  private compared(id: string): boolean {
    return !!this.compare && SIDES.some((side) => [...this.compare!.marks[side].primary, ...this.compare!.marks[side].supporting].includes(id));
  }

  private applyQuality(): void {
    const ratio = this.state.quality === 'low' ? 1 : this.state.quality === 'high' ? Math.min(window.devicePixelRatio, 2) : this.basePixelRatio;
    this.renderer.setPixelRatio(ratio);
    this.resize();
  }

  private paint({ info, mesh }: Pick<Region, 'info' | 'mesh'>): void {
    const { color } = mesh.material;
    const selected = this.state.selectedId === info.id || this.state.highlightIds.includes(info.id);
    const supporting = !selected && this.state.supportIds.includes(info.id);
    if (selected) color.copy(SELECTED);
    else if (supporting) color.copy(SUPPORT);
    else if (this.state.surfaceStyle === 'atlas') color.setHex(baseColor(info.id, this.atlasIds));
    // The dark ghost colour is only for a faint surface. A nearly solid one keeps its own colour, or it turns navy.
    else if (mesh.material.opacity < 1) color.copy(info.group === 'cortex' ? IVORY : IVORY_DEEP).lerp(GHOST, 1 - THREE.MathUtils.smoothstep(mesh.material.opacity, 0.25, 0.9));
    else color.copy(info.group === 'cortex' ? IVORY : IVORY_DEEP);
    mesh.material.emissive.copy(SELECTED);
    mesh.material.emissiveIntensity = selected ? 0.12 : 0;
    if (this.hoveredId === info.id) color.lerp(HOVER, selected ? 0.3 : 0.65);
  }

  private updateOutline(offset: number | undefined): void {
    const axis = this.state.clip.axis;
    this.planeOutline.visible = this.clipping && this.state.showOutline;
    if (!axis || offset === undefined) return;
    const dir = AXIS_DIRECTION[axis];
    const n = dir.findIndex((v) => v !== 0);
    const [u, v] = [0, 1, 2].filter((i) => i !== n);
    const points = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ].map(([a, b]) => {
      const p = [0, 0, 0];
      p[n] = offset * dir[n];
      p[u] = (a ? this.bounds.max : this.bounds.min).getComponent(u) * 1.05;
      p[v] = (b ? this.bounds.max : this.bounds.min).getComponent(v) * 1.05;
      return new THREE.Vector3(...p);
    });
    this.planeOutline.geometry.setFromPoints(points);
  }

  private setHovered(id: string | null, x = 0, y = 0): void {
    if (id !== this.hoveredId) {
      const changed = [this.hoveredId, id];
      this.hoveredId = id;
      for (const key of changed) {
        const region = key ? this.regions.get(key) : undefined;
        if (region) this.paint(region);
      }
      this.applySection(clipPlane(this.bounds.min.toArray(), this.bounds.max.toArray(), this.state.clip)?.offset);
      this.renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      this.invalidate();
    }
    this.onHover(id, x, y);
  }

  private readonly handleDown = (e: PointerEvent) => {
    // A second finger means a pinch or pan, never a tap.
    this.press = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    this.pointer = null;
    this.setHovered(null);
  };

  private readonly handleMove = (e: PointerEvent) => {
    // Picking is deferred to the render loop: at most once per frame, and never while dragging.
    if (e.pointerType === 'mouse' && e.buttons === 0) this.pointer = { x: e.clientX, y: e.clientY };
  };

  private readonly handleUp = (e: PointerEvent) => {
    const press = this.press;
    this.press = null;
    if (!press || press.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) return;
    this.onSelect(this.pick(e.clientX, e.clientY));
  };

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.renderer.setSize(width, height);
    this.network.resize(width, height);
    const before = this.fit().distance;
    this.camera.aspect = width / height;
    this.applyFraming();
    if (this.regions.size) {
      // Keep the user's zoom relative to the new fit.
      const { distance } = this.fit();
      this.controls.maxDistance = distance * 3;
      this.camera.position.sub(this.controls.target).multiplyScalar(distance / before).add(this.controls.target);
    }
    this.invalidate();
  }

  private invalidate(): void {
    this.dirty = true;
  }

  private frameStats(): FrameStats {
    const { calls, triangles } = this.renderer.info.render;
    return { drawCalls: calls, triangles };
  }

  /** Renders only when something changed. */
  private readonly tick = () => {
    this.frame = requestAnimationFrame(this.tick);
    // Timed trials get the main thread and the GPU to themselves.
    if (this.benchmarking || this.paused) return;
    // update() would pull a scripted camera back inside the orbit limits.
    if (this.controls.enabled) this.controls.update();
    if (this.network.update(performance.now() / 1000, this.animate)) this.invalidate();
    if (this.compare) {
      // The slots can move (page scroll, panel resize) without anything in the scene changing.
      const key = SIDES.map((s) => Object.values(this.compare!.slots[s]?.getBoundingClientRect().toJSON() ?? {}).join(',')).join(';');
      if (key !== this.slotKey) {
        this.slotKey = key;
        this.invalidate();
      }
    }
    if (this.pointer) {
      const { x, y } = this.pointer;
      this.pointer = null;
      this.setHovered(this.pick(x, y), x, y);
    }
    if (!this.dirty) return;
    this.dirty = false;
    this.render();
    this.onFrame(this.frameStats());
    this.onRender();
  };
}
