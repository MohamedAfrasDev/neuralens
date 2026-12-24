import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeRegion, searchRegions } from './regions';
import { ScanlineFiller, Segments, buildSlabs, intersect } from './slice';
import { DEFAULT_STATE, VOLUMES, canIsolate, choosePick, solidRegions, clipPlane, resolveAppearance } from './state';

const manifest = JSON.parse(readFileSync('public/assets/brain-regions.json', 'utf8'));
const ids: string[] = manifest.meshes.map((m: { id: string }) => m.id);
const regions = ids.map(describeRegion);

describe('shipped assets', () => {
  it('GLB carries exactly the 102 manifest IDs in region_id', () => {
    const glb = readFileSync('public/assets/brain.glb');
    const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
    const found = json.nodes.filter((n: { mesh?: number }) => n.mesh !== undefined).map((n: { extras: { region_id: string } }) => n.extras.region_id);
    expect(found).toHaveLength(102);
    expect([...found].sort()).toEqual([...ids].sort());
  });
});

describe('regions', () => {
  it('names every region uniquely', () => {
    expect(new Set(regions.map((r) => r.name)).size).toBe(102);
    expect(describeRegion('sub_left_thalamus_proper')).toMatchObject({ name: 'Left thalamus', hemisphere: 'left' });
    expect(describeRegion('dk_rh_precentral')).toMatchObject({ group: 'cortex', hemisphere: 'right' });
  });
  it('searches by all terms', () => {
    expect(searchRegions(regions, 'right hippo').map((r) => r.id)).toEqual([
      'dk_rh_parahippocampal',
      'sub_right_hippocampus',
    ].sort((a, b) => describeRegion(a).name.localeCompare(describeRegion(b).name)));
  });
});

describe('appearance', () => {
  const cortex = describeRegion('dk_lh_insula');
  const deep = describeRegion('sub_left_putamen');
  it('hides cortex at zero opacity, even when selected', () => {
    const s = { ...DEFAULT_STATE, cortexOpacity: 0, selectedId: cortex.id };
    expect(resolveAppearance(cortex, s).visible).toBe(false);
  });
  it('draws a marked outer area as tinted glass in a see-through brain, and keeps inside areas solid', () => {
    const outer = describeRegion('dk_lh_superiorparietal');
    const marked = { ...DEFAULT_STATE, highlightIds: [outer.id, cortex.id] };
    expect(resolveAppearance(outer, marked).opacity).toBe(1);
    const through = { ...marked, cortexOpacity: 0.15 };
    expect(resolveAppearance(outer, through).opacity).toBe(0.55);
    expect(resolveAppearance(cortex, through).opacity).toBe(1);
  });
  it('keeps subcortical independent of cortex opacity', () => {
    expect(resolveAppearance(deep, { ...DEFAULT_STATE, cortexOpacity: 0 })).toEqual({ visible: true, opacity: 1 });
    expect(resolveAppearance(deep, { ...DEFAULT_STATE, showSubcortical: false }).visible).toBe(false);
  });
  it('isolation overrides everything else', () => {
    const s = { ...DEFAULT_STATE, cortexOpacity: 0, showSubcortical: false, isolatedIds: [cortex.id] };
    expect(resolveAppearance(cortex, s)).toEqual({ visible: true, opacity: 1 });
    expect(resolveAppearance(deep, s).visible).toBe(false);
    expect(resolveAppearance(deep, { ...s, focus: true })).toEqual({ visible: true, opacity: 0.06 });
    const closed = { ...s, isolatedIds: [deep.id] };
    expect(resolveAppearance(deep, closed)).toEqual({ visible: true, opacity: 1 });
    expect(resolveAppearance(cortex, closed).visible).toBe(false);
    expect(resolveAppearance(deep, { ...s, isolatedIds: null }).visible).toBe(false);
  });
});

describe('picking', () => {
  it('passes through faint ghosts only when something solid is behind', () => {
    expect(choosePick([{ opacity: 0.06 }, { opacity: 1 }])?.opacity).toBe(1);
    expect(choosePick([{ opacity: 0.06 }])?.opacity).toBe(0.06);
    expect(choosePick([{ opacity: 0.5 }, { opacity: 1 }])?.opacity).toBe(0.5);
    expect(choosePick([])).toBeNull();
  });
});

describe('clipping', () => {
  const min: [number, number, number] = [-10, -20, -30];
  const max: [number, number, number] = [10, 20, 30];
  const kept = (axis: 'sagittal' | 'coronal' | 'axial', flip: boolean, p: number[]) => {
    const spec = clipPlane(min, max, { axis, position: 0.5, flip })!;
    return spec.normal.reduce((sum, n, i) => sum + n * p[i], spec.constant) >= 0;
  };
  it('keeps left, posterior and inferior by default', () => {
    expect(kept('sagittal', false, [-5, 0, 0])).toBe(true);
    expect(kept('coronal', false, [0, 0, 5])).toBe(true);
    expect(kept('coronal', false, [0, 0, -5])).toBe(false);
    expect(kept('axial', false, [0, 5, 0])).toBe(false);
  });
  it('reverses with flip', () => {
    expect(kept('sagittal', true, [-5, 0, 0])).toBe(false);
    expect(kept('sagittal', true, [5, 0, 0])).toBe(true);
  });
  it('spans the bounds', () => {
    expect(clipPlane(min, max, { axis: 'coronal', position: 0, flip: false })!.offset).toBe(-30);
    expect(clipPlane(min, max, { axis: 'coronal', position: 1, flip: false })!.offset).toBe(30);
    expect(clipPlane(min, max, { axis: null, position: 0.5, flip: false })).toBeNull();
  });
});

describe('cross-section', () => {
  // A cube from 0.5 to 8.5 with a cube-shaped cavity, both closed.
  const box = (lo: number, hi: number, base: number) => {
    const p: number[] = [];
    for (let i = 0; i < 8; i++) p.push(i & 1 ? hi : lo, i & 2 ? hi : lo, i & 4 ? hi : lo);
    const faces = [0,2,1,1,2,3,4,5,6,5,7,6,0,1,4,1,5,4,2,6,3,3,6,7,0,4,2,2,4,6,1,3,5,3,7,5];
    return { p, f: faces.map((i) => i + base) };
  };
  const outer = box(0.5, 8.5, 0);
  const inner = box(2.5, 6.5, 8);
  const hollow = {
    positions: new Float32Array([...outer.p, ...inner.p]),
    indices: new Uint32Array([...outer.f, ...inner.f]),
  };
  const view = { u0: 0, v0: 0, scale: 1 };
  const cut = (mesh: typeof hollow, offset: number) => {
    const segments = new Segments();
    intersect(mesh, buildSlabs(mesh, 2), 2, 0, 1, offset, segments);
    const raster = { width: 10, height: 10, data: new Uint8Array(100) };
    const closed = new ScanlineFiller().fill(segments, view, raster, 1);
    return { closed, area: raster.data.reduce((a, b) => a + b, 0), segments };
  };

  it('leaves cavities empty', () => {
    expect(cut(hollow, 4)).toMatchObject({ closed: true, area: 64 - 16 });
    expect(cut(hollow, 1.5)).toMatchObject({ closed: true, area: 64 });
  });
  it('draws nothing outside the mesh', () => {
    expect(cut(hollow, 9).area).toBe(0);
    expect(cut(hollow, -3).area).toBe(0);
  });
  it('stays closed when the plane passes exactly through vertices', () => {
    for (const offset of [0.5, 2.5, 6.5, 8.5]) expect(cut(hollow, offset).closed).toBe(true);
  });
  it('refuses to cap an open surface', () => {
    const open = { positions: hollow.positions, indices: new Uint32Array(outer.f.slice(0, 30)) };
    expect(cut(open, 4)).toMatchObject({ closed: false, area: 0 });
  });
});

it('applies isolation and restoration rules to all 102 classified IDs', () => {
  const results = JSON.parse(readFileSync('public/assets/isolation/manifest.json', 'utf8')).regions;
  const rows = readFileSync('engine/isolation-region-classification.csv', 'utf8').trim().split(/\r?\n/).slice(1);
  const qa = new Map(rows.map(line => {
    const match = line.match(/^"([^"]+)","([^"]+)"/);
    if (!match) throw new Error('Invalid classification row');
    return [match[1], match[2]] as const;
  }));
  expect([...qa.keys()].sort()).toEqual([...ids].sort());
  for (const target of regions) {
    const open = qa.get(target.id) === 'Open surface requiring contextual visualization';
    expect(qa.get(target.id)).toBe(open ? 'Open surface requiring contextual visualization' : 'Existing closed volume');
    const passed = results[target.id].status === 'passed';
    expect(canIsolate(target.id)).toBe(passed);
    // An open parcel may only be isolatable through its own validated volume.
    if (open && passed) expect(VOLUMES[target.id]).toBeDefined();
    const isolated = { ...DEFAULT_STATE, selectedId: target.id, isolatedIds: [target.id] };
    for (const region of regions) {
      const expected = region.id === target.id ? { visible: true, opacity: 1 } : { visible: false, opacity: 1 };
      expect(resolveAppearance(region, isolated), `${target.id} / ${region.id}`).toEqual(expected);
    }
    const restored = { ...isolated, isolatedIds: null, selectedId: null };
    for (const region of regions) expect(resolveAppearance(region, restored)).toEqual(resolveAppearance(region, DEFAULT_STATE));
  }
});

it('every reconstructed volume is edge-closed and carries its region_id', () => {
  for (const [id, path] of Object.entries(VOLUMES)) {
    const glb = readFileSync(`public/assets/${path}`);
    const jsonLength = glb.readUInt32LE(12);
    const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString('utf8'));
    expect(json.nodes.map((n: { extras?: { region_id?: string } }) => n.extras?.region_id)).toContain(id);
    const bin = glb.subarray(28 + jsonLength);
    const primitive = json.meshes[0].primitives[0];
    const read = (index: number) => {
      const a = json.accessors[index];
      const view = json.bufferViews[a.bufferView];
      const offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
      const size = a.componentType === 5123 ? 2 : 4;
      const length = a.count * (a.type === 'VEC3' ? 3 : 1);
      return Array.from({ length }, (_, i) =>
        a.componentType === 5126 ? bin.readFloatLE(offset + i * size) : bin.readUIntLE(offset + i * size, size),
      );
    };
    const p = read(primitive.attributes.POSITION);
    // glTF splits vertices at sharp edges, so weld by position before counting edges.
    const welded = new Map<string, number>();
    const map = Array.from({ length: p.length / 3 }, (_, i) => {
      const k = p.slice(i * 3, i * 3 + 3).join();
      if (!welded.has(k)) welded.set(k, welded.size);
      return welded.get(k)!;
    });
    const edges = new Map<string, number>();
    const f = read(primitive.indices).map((i) => map[i]);
    for (let i = 0; i < f.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = f[i + j];
        const b = f[i + ((j + 1) % 3)];
        const k = a < b ? `${a},${b}` : `${b},${a}`;
        edges.set(k, (edges.get(k) ?? 0) + 1);
      }
    expect([...edges.values()].filter((n) => n !== 2)).toHaveLength(0);
  }
}, 20_000);

it('draws closed volumes for focused parcels and for deep or cerebellar parts that stand out', () => {
  const [a, b, inside] = ['dk_lh_superiorparietal', 'dk_lh_superiorfrontal', 'dk_lh_insula'];
  const cerebellum = 'sub_left_cerebellum_cortex';
  const ghosted = { ...DEFAULT_STATE, cortexOpacity: 0.12, highlightIds: [a, b, inside, cerebellum] };
  // Seen through glass, an outer patch stays on the shell. An inside one needs its thickness, or it looks torn.
  expect(solidRegions(ghosted)).toEqual([inside, cerebellum]);
  expect(solidRegions({ ...DEFAULT_STATE, isolatedIds: [a], focus: true })).toEqual([a]);
  // Nothing extra is downloaded while the surface is opaque or being cut.
  expect(solidRegions({ ...ghosted, cortexOpacity: 1 })).toEqual([]);
  expect(solidRegions({ ...ghosted, clip: { ...DEFAULT_STATE.clip, axis: 'coronal' } })).toEqual([]);
});
