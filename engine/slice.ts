/**
 * Plane / closed-mesh cross-sections. No Three.js. Buffers are allocated once and reused,
 * so moving the slicing plane creates no garbage.
 */

export interface SliceMesh {
  positions: Float32Array;
  indices: Uint32Array;
}

/** Triangles bucketed by the 1-unit slabs they span along one axis. */
export interface SlabIndex {
  min: number;
  start: Uint32Array;
  triangles: Uint32Array;
}

export function buildSlabs({ positions, indices }: SliceMesh, axis: number): SlabIndex {
  const count = indices.length / 3;
  const lo = new Int32Array(count);
  const hi = new Int32Array(count);
  let min = Infinity;
  let max = -Infinity;
  for (let t = 0; t < count; t++) {
    const a = positions[indices[t * 3] * 3 + axis];
    const b = positions[indices[t * 3 + 1] * 3 + axis];
    const c = positions[indices[t * 3 + 2] * 3 + axis];
    lo[t] = Math.floor(Math.min(a, b, c));
    hi[t] = Math.floor(Math.max(a, b, c));
    min = Math.min(min, lo[t]);
    max = Math.max(max, hi[t]);
  }
  const slabs = count ? max - min + 1 : 0;
  const start = new Uint32Array(slabs + 1);
  for (let t = 0; t < count; t++) for (let s = lo[t]; s <= hi[t]; s++) start[s - min + 1]++;
  for (let s = 1; s <= slabs; s++) start[s] += start[s - 1];
  const fill = start.slice();
  const triangles = new Uint32Array(start[slabs]);
  for (let t = 0; t < count; t++) for (let s = lo[t]; s <= hi[t]; s++) triangles[fill[s - min]++] = t;
  return { min, start, triangles };
}

/** Growable list of 2D segments (x0, y0, x1, y1). */
export class Segments {
  data = new Float32Array(1 << 14);
  length = 0;

  push(x0: number, y0: number, x1: number, y1: number): void {
    if (this.length + 4 > this.data.length) {
      const grown = new Float32Array(this.data.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    this.data[this.length++] = x0;
    this.data[this.length++] = y0;
    this.data[this.length++] = x1;
    this.data[this.length++] = y1;
  }
}

/**
 * Intersects the mesh with the plane `p[axis] = offset`, writing segments in (u, v) coordinates.
 * A vertex exactly on the plane counts as below it, which keeps contours of closed meshes closed.
 */
export function intersect(
  { positions, indices }: SliceMesh,
  slabs: SlabIndex,
  axis: number,
  u: number,
  v: number,
  offset: number,
  out: Segments,
): void {
  out.length = 0;
  const s = Math.floor(offset) - slabs.min;
  if (s < 0 || s >= slabs.start.length - 1) return;
  const point = [0, 0, 0, 0];
  for (let k = slabs.start[s]; k < slabs.start[s + 1]; k++) {
    const t = slabs.triangles[k] * 3;
    let found = 0;
    for (let e = 0; e < 3; e++) {
      let i = indices[t + e];
      let j = indices[t + ((e + 1) % 3)];
      // Order by vertex index so both triangles sharing an edge compute an identical point.
      if (i > j) [i, j] = [j, i];
      const di = positions[i * 3 + axis] - offset;
      const dj = positions[j * 3 + axis] - offset;
      if (di > 0 === dj > 0) continue;
      const f = di / (di - dj);
      point[found++] = positions[i * 3 + u] + f * (positions[j * 3 + u] - positions[i * 3 + u]);
      point[found++] = positions[i * 3 + v] + f * (positions[j * 3 + v] - positions[i * 3 + v]);
    }
    if (found === 4) out.push(point[0], point[1], point[2], point[3]);
  }
}

export interface Raster {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface Window2D {
  u0: number;
  v0: number;
  /** Pixels per model unit. */
  scale: number;
}

/** Even-odd scanline fill. Nested loops become holes without any triangulation. */
export class ScanlineFiller {
  private counts = new Uint32Array(0);
  private offsets = new Uint32Array(0);
  private cursor = new Uint32Array(0);
  private xs = new Float32Array(1 << 14);

  /**
   * Writes `code` inside the contours. Returns false, writing nothing, if any row has an odd
   * number of crossings, meaning the contour is open and must not be capped.
   */
  fill(segments: Segments, view: Window2D, raster: Raster, code: number): boolean {
    const { width, height, data } = raster;
    if (this.counts.length !== height) {
      this.counts = new Uint32Array(height);
      this.offsets = new Uint32Array(height);
      this.cursor = new Uint32Array(height);
    }
    const { counts, offsets, cursor } = this;
    counts.fill(0);
    const s = segments.data;
    let total = 0;
    // Rows are sampled at pixel centres; the half-open range counts a shared endpoint once.
    for (let i = 0; i < segments.length; i += 4) {
      const y0 = (s[i + 1] - view.v0) * view.scale - 0.5;
      const y1 = (s[i + 3] - view.v0) * view.scale - 0.5;
      const first = Math.max(Math.ceil(Math.min(y0, y1)), 0);
      const last = Math.min(Math.ceil(Math.max(y0, y1)), height);
      for (let row = first; row < last; row++) counts[row]++;
      total += Math.max(last - first, 0);
    }
    if (!total) return true;
    let sum = 0;
    for (let row = 0; row < height; row++) {
      if (counts[row] & 1) return false;
      offsets[row] = cursor[row] = sum;
      sum += counts[row];
    }
    if (this.xs.length < total) this.xs = new Float32Array(total * 2);
    const xs = this.xs;
    for (let i = 0; i < segments.length; i += 4) {
      const x0 = (s[i] - view.u0) * view.scale - 0.5;
      const y0 = (s[i + 1] - view.v0) * view.scale - 0.5;
      const x1 = (s[i + 2] - view.u0) * view.scale - 0.5;
      const y1 = (s[i + 3] - view.v0) * view.scale - 0.5;
      const first = Math.max(Math.ceil(Math.min(y0, y1)), 0);
      const last = Math.min(Math.ceil(Math.max(y0, y1)), height);
      for (let row = first; row < last; row++) xs[cursor[row]++] = x0 + ((row - y0) / (y1 - y0)) * (x1 - x0);
    }
    for (let row = 0; row < height; row++) {
      const from = offsets[row];
      const to = from + counts[row];
      // Insertion sort: rows hold few crossings.
      for (let i = from + 1; i < to; i++) {
        const x = xs[i];
        let j = i - 1;
        while (j >= from && xs[j] > x) xs[j + 1] = xs[j--];
        xs[j + 1] = x;
      }
      for (let i = from; i < to; i += 2) {
        const a = Math.max(Math.ceil(xs[i]), 0);
        const b = Math.min(Math.ceil(xs[i + 1]), width);
        if (b > a) data.fill(code, row * width + a, row * width + b);
      }
    }
    return true;
  }
}
