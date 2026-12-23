/** Curves that illustrate relationships between regions. They are not fibre tracts or measured activity. */
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

export interface NetworkLink {
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** The relationship being read about. */
  active: boolean;
  /** Set when another one is active. */
  quiet: boolean;
}

const IDLE = 0x0c5668;
const ACTIVE = 0x8a4f00;
const SEGMENTS = 40;
const REVEAL_SECONDS = 0.7;

interface Drawn {
  curve: THREE.QuadraticBezierCurve3;
  geometry: LineGeometry;
  dot: THREE.Mesh;
}

export class NetworkView {
  readonly group = new THREE.Group();
  private drawn: Drawn[] = [];
  private materials: THREE.Material[] = [];
  /** Node markers and their radius as a share of the camera distance, so they keep their size on screen. */
  private balls: { mesh: THREE.Mesh; radius: number }[] = [];
  private started = 0;
  private readonly sphere = new THREE.SphereGeometry(1, 16, 10);

  /** Line widths are in screen pixels, so `width` and `height` are the canvas size in CSS pixels. */
  set(links: readonly NetworkLink[], width: number, height: number, now: number): void {
    this.clear();
    this.started = now;
    const basic = (color: number, opacity: number) => {
      const m = new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, depthWrite: false });
      this.materials.push(m);
      return m;
    };
    const ball = (at: THREE.Vector3, radius: number, color: number, opacity: number, order: number) => {
      const mesh = new THREE.Mesh(this.sphere, basic(color, opacity));
      mesh.position.copy(at);
      mesh.renderOrder = order;
      this.group.add(mesh);
      this.balls.push({ mesh, radius });
      return mesh;
    };
    for (const { from, to, active, quiet } of links) {
      const middle = from.clone().add(to).multiplyScalar(0.5);
      // Bow outwards from the centre so curves arc over the surface instead of cutting through it.
      const control = middle.clone().add(middle.clone().normalize().multiplyScalar(from.distanceTo(to) * 0.4));
      const curve = new THREE.QuadraticBezierCurve3(from, control, to);
      const geometry = new LineGeometry();
      geometry.setPositions(curve.getPoints(SEGMENTS).flatMap((p) => [p.x, p.y, p.z]));
      geometry.instanceCount = 0;
      const color = active ? ACTIVE : IDLE;
      const strength = quiet ? 0.28 : 1;
      const pixels = active ? 3.4 : 2;
      // A faint pass shows where a curve runs behind tissue. In front, a pale edge under the line keeps it
      // readable against both the ivory cortex and the amber highlights.
      for (const [linewidth, tint, opacity, depthTest, order] of [
        [pixels, color, 0.32, false, 4],
        [pixels + 2.5, 0xffffff, 0.75, true, 5],
        [pixels, color, 1, true, 6],
      ] as const) {
        const material = new LineMaterial({ color: tint, linewidth, opacity: opacity * strength, transparent: true, depthTest, depthWrite: false });
        material.resolution.set(width, height);
        this.materials.push(material);
        const line = new Line2(geometry, material);
        line.renderOrder = order;
        this.group.add(line);
      }
      for (const point of [from, to]) {
        ball(point, active ? 0.0045 : 0.0035, 0xffffff, strength, 7);
        ball(point, active ? 0.0031 : 0.0023, color, strength, 8);
      }
      this.drawn.push({ curve, geometry, dot: ball(from, 0.002, color, strength, 9) });
    }
  }

  get count(): number {
    return this.drawn.length;
  }

  resize(width: number, height: number): void {
    for (const material of this.materials) if (material instanceof LineMaterial) material.resolution.set(width, height);
  }

  /** Keeps markers the same size on screen. Call before drawing with the camera's distance. */
  scale(distance: number): void {
    for (const { mesh, radius } of this.balls) mesh.scale.setScalar(radius * distance);
  }

  /** Grows new curves and, when `flow` is on, moves a marker along each. Returns whether anything changed. */
  update(now: number, flow: boolean): boolean {
    if (!this.drawn.length) return false;
    // Without motion, curves appear complete.
    const grown = flow ? Math.min(1, (now - this.started) / REVEAL_SECONDS) : 1;
    let changed = false;
    for (const [i, { curve, geometry, dot }] of this.drawn.entries()) {
      const count = Math.floor(grown * SEGMENTS);
      if (geometry.instanceCount !== count) {
        geometry.instanceCount = count;
        changed = true;
      }
      dot.visible = flow && grown === 1;
      if (dot.visible) {
        curve.getPoint((now * 0.18 + i * 0.37) % 1, dot.position);
        changed = true;
      }
    }
    return changed;
  }

  clear(): void {
    for (const { geometry } of this.drawn) geometry.dispose();
    for (const material of this.materials) material.dispose();
    this.group.clear();
    this.drawn = [];
    this.materials = [];
    this.balls = [];
  }

  dispose(): void {
    this.clear();
    this.sphere.dispose();
  }
}
