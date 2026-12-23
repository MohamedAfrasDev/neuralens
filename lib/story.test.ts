import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { cavity } from '../engine/BrainEngine';
import { resolveAppearance } from '../engine/state';
import { describeRegion } from '../engine/regions';
import { EVERYDAY, FUNCTIONS, LANDING_FUNCTIONS, functionIds } from './functions';
import { PARTS, labelOf } from './part-info';
import { parseRoute } from './route';
import { CHAPTERS, CUT, HABIT_GROUPS, chapterAt, chapterView, cutPosition } from './story';

const manifest = JSON.parse(readFileSync('public/assets/brain-regions.json', 'utf8'));
const meshIds: string[] = manifest.meshes.map((m: { id: string }) => m.id);

describe('functions', () => {
  it.each(FUNCTIONS)('$id only marks real parts that have a described role and research', (f) => {
    for (const id of functionIds(f)) {
      expect(meshIds).toContain(id);
      expect(PARTS[labelOf(id)].sources.length, id).toBeGreaterThan(0);
    }
    // Never a single group standing for a whole behaviour.
    expect(f.groups.length).toBeGreaterThan(1);
    if (f.link) expect(parseRoute(f.link.hash)).not.toBeNull();
  });
  it('offers four on the landing page', () => {
    expect(LANDING_FUNCTIONS).toEqual(['attention', 'memory', 'planning', 'senses']);
  });
  it('gives every functional part a plain line and an everyday example', () => {
    const labels = new Set(meshIds.map(labelOf).filter((l) => PARTS[l]?.functions.length && !/^cc_|vent/.test(l)));
    labels.add('ventraldc');
    expect([...labels].filter((l) => !EVERYDAY[l])).toEqual([]);
  });
});

describe('landing story', () => {
  const anchors = [0, 1000, 2500, 4000, 5500, 6500];

  it('rests on a chapter around its anchor and moves between them', () => {
    expect(chapterAt(0, anchors, 200)).toBe(0);
    expect(chapterAt(1100, anchors, 200)).toBe(1);
    expect(chapterAt(1750, anchors, 200)).toBeCloseTo(1.5);
    expect(chapterAt(6500, anchors, 200)).toBe(5);
    expect(chapterAt(99999, anchors, 200)).toBe(5);
  });
  it('never goes backwards as the page scrolls down', () => {
    let last = 0;
    for (let y = 0; y <= 6500; y += 25) {
      const s = chapterAt(y, anchors, 200);
      expect(s).toBeGreaterThanOrEqual(last);
      last = s;
    }
  });
  it('cuts only around the inside chapter, in steps, and stops past the midline', () => {
    expect(cutPosition(1)).toBeNull();
    expect(cutPosition(3)).toBe(CUT);
    expect(cutPosition(4)).toBeNull();
    const seen = new Set<number>();
    for (let s = 2.5; s <= 3.5; s += 0.001) seen.add(cutPosition(s) ?? 1);
    expect(seen.size).toBeLessThanOrEqual(26);
  });
  it('restores the plain brain at both ends and marks only real parts', () => {
    for (const i of [0, CHAPTERS.indexOf('choose'), CHAPTERS.indexOf('lab')]) {
      const view = chapterView(i, 'memory');
      expect([view.cortexOpacity, view.highlightIds.length, view.clip.axis, view.surfaceStyle]).toEqual([1, 0, null, 'anatomical']);
    }
    for (const id of HABIT_GROUPS.flatMap((g) => g.ids)) expect(meshIds).toContain(id);
  });
  it('shows a chosen deep structure through a ghosted surface', () => {
    const view = chapterView(CHAPTERS.indexOf('parts'), 'memory');
    expect(resolveAppearance(describeRegion('sub_left_hippocampus'), view).opacity).toBe(1);
    expect(view.cortexOpacity).toBeLessThan(0.35);
  });
});

describe('fold shading', () => {
  it('darkens hollows and not ridges, without moving a vertex', () => {
    const curved = (k: number) => {
      const g = new THREE.PlaneGeometry(2, 2, 16, 16);
      const p = g.attributes.position;
      for (let v = 0; v < p.count; v++) p.setZ(v, k * (p.getX(v) ** 2 + p.getY(v) ** 2));
      g.computeVertexNormals();
      return g;
    };
    const middle = 8 * 17 + 8;
    const hollow = curved(0.6);
    const before = Array.from(hollow.attributes.position.array);
    expect(cavity(hollow)[middle]).toBeGreaterThan(0.05);
    expect(cavity(curved(-0.6))[middle]).toBe(0);
    expect(Array.from(hollow.attributes.position.array)).toEqual(before);
  });
});
