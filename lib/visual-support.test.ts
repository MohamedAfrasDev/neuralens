import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { DEFAULT_STATE, type ViewState } from '@/engine/state';
import { VISIBLE_PIXELS, betterPose, chooseView, pixelsOf, tint, unseenNames, type StaticManifest } from './static-views';
import { STRUCTURES } from './anatomy';
import { FUNCTIONS, functionIds } from './functions';
import { BRAIN_SYSTEMS } from './lifestyle/systems';
import { probeWebGL, requestedMode } from './visual-support';

const manifest = JSON.parse(readFileSync('public/assets/views/views.json', 'utf8')) as StaticManifest;
const state = (patch: Partial<ViewState>): ViewState => ({ ...DEFAULT_STATE, ...patch });
const left = { azimuth: -90, elevation: 0 };

describe('choosing how to draw the brain', () => {
  it('asks for WebGL 2 once and lets the probe context go', () => {
    let released = 0;
    const context = { getExtension: () => ({ loseContext: () => released++ }) };
    expect(probeWebGL(() => ({ getContext: (() => context) as never }))).toBe(true);
    expect(released).toBe(1);
    expect(probeWebGL(() => ({ getContext: (() => null) as never }))).toBe(false);
    expect(
      probeWebGL(() => {
        throw new Error('blocked');
      }),
    ).toBe(false);
  });

  it('honours a version asked for in the address', () => {
    expect(requestedMode('?visual=static')).toBe('static');
    expect(requestedMode('?visual=text')).toBe('text');
    expect(requestedMode('?visual=3d')).toBeNull();
  });
});

describe('illustrated views', () => {
  it('has a picture and, apart from cuts, a region map for every view', () => {
    for (const [name, view] of Object.entries(manifest.views)) {
      expect(() => readFileSync(`public/assets/views/${name}.webp`)).not.toThrow();
      if (view.kind !== 'section') expect(() => readFileSync(`public/assets/views/${name}.ids.png`)).not.toThrow();
    }
  });

  it('shows the outer surface from the side asked for', () => {
    expect(chooseView(manifest, state({}), left)).toBe('left');
    expect(chooseView(manifest, state({}), { azimuth: 180, elevation: 0 })).toBe('front');
  });

  it('looks inside when something marked lies under the surface', () => {
    const view = chooseView(manifest, state({ highlightIds: ['sub_left_hippocampus', 'sub_right_hippocampus'], cortexOpacity: 0.15 }), left);
    expect(['internal', 'medial']).toContain(manifest.views[view].kind);
    expect(unseenNames(manifest, manifest.views[view], ['sub_left_hippocampus', 'sub_right_hippocampus'], () => 'Hippocampus')).toEqual([]);
  });

  it('never claims a hidden structure is on the outer surface', () => {
    const { views, ids } = manifest;
    for (const view of Object.values(views).filter((v) => v.kind === 'surface')) {
      expect(view.regions?.[ids.indexOf('sub_left_hippocampus') + 1]?.[0] ?? 0).toBeLessThan(60);
      expect(ids).toContain('sub_left_hippocampus');
    }
  });

  it('follows a cross-section', () => {
    for (const axis of ['sagittal', 'coronal', 'axial'] as const) {
      expect(chooseView(manifest, state({ clip: { axis, position: 0.3, flip: false } }), left)).toBe(`section-${axis}`);
    }
  });

  it('colours only the pixels of marked regions', () => {
    const picture = new Uint8ClampedArray([200, 200, 200, 255, 200, 200, 200, 255]);
    const map = new Uint8ClampedArray([1, 1, 1, 255, 2, 2, 2, 255]);
    const out = new Uint8ClampedArray(8);
    tint(picture, map, [undefined, [100, 50, 0]], out);
    expect([...out]).toEqual([100, 50, 0, 255, 200, 200, 200, 255]);
  });
});

describe('every marked part can be shown in the illustrations', () => {
  const mapped = [
    ...FUNCTIONS.flatMap((f) => functionIds(f)),
    ...STRUCTURES.flatMap((s) => s.ids),
    ...Object.values(BRAIN_SYSTEMS).flatMap((s) => s.ids),
  ];

  it('has at least one view that shows each mapped region, apart from three buried in folds', () => {
    const missing = [...new Set(mapped)].filter((id) => !Object.values(manifest.views).some((v) => pixelsOf(manifest, v, id) >= VISIBLE_PIXELS));
    // Heschl's gyrus and the banks of the temporal sulcus lie inside folds. The app says so in words.
    expect(missing.sort()).toEqual(['dk_lh_transversetemporal', 'dk_rh_bankssts', 'dk_rh_transversetemporal']);
  });

  it('offers a turn only when another view really shows more', () => {
    const marked = state({ highlightIds: ['dk_rh_pericalcarine'] });
    const turn = betterPose(manifest, marked, 'left');
    expect(turn).not.toBeNull();
    const name = chooseView(manifest, marked, { ...turn!, chosen: true });
    expect(pixelsOf(manifest, manifest.views[name], 'dk_rh_pericalcarine')).toBeGreaterThanOrEqual(VISIBLE_PIXELS);
    expect(betterPose(manifest, marked, name)).toBeNull();
  });
});
