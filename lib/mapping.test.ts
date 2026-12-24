/** Every highlight in the app must point at a mesh that exists, on both sides where the part is paired. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeRegion } from '@/engine/regions';
import { GROUPS, STRUCTURES } from './anatomy';
import { FUNCTIONS, functionIds } from './functions';
import { BRAIN_SYSTEMS } from './lifestyle/systems';
import { ANCHORS } from './relations';
import { SCENARIOS } from './scenarios';

const meshes = (JSON.parse(readFileSync('public/assets/brain-regions.json', 'utf8')) as { meshes: { id: string }[] }).meshes.map((m) => m.id);
const known = new Set(meshes);
const other = (id: string) => id.replace(/_(lh|rh|left|right)_/, (_, side) => `_${{ lh: 'rh', rh: 'lh', left: 'right', right: 'left' }[side as 'lh']}_`);

const lists: [string, string[]][] = [
  ...FUNCTIONS.flatMap((f) => f.groups.map((g): [string, string[]] => [`${f.id}: ${g.tag}`, g.ids])),
  ...STRUCTURES.map((s): [string, string[]] => [`structure ${s.id}`, s.ids]),
  ...Object.entries(BRAIN_SYSTEMS).map(([id, s]): [string, string[]] => [`system ${id}`, s.ids]),
];

describe('anatomical mappings', () => {
  it('keeps the 102 region identifiers', () => {
    expect(meshes).toHaveLength(102);
    expect(known.size).toBe(102);
  });

  it.each(lists)('%s names real meshes, once each, on both sides', (_, ids) => {
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(known, id).toContain(id);
      expect(ids, `${id} has no partner`).toContain(other(id));
    }
  });

  it('lets every region be found by browsing, apart from unlabelled surface', () => {
    const listed = new Set(GROUPS.flatMap((g) => g.items.flatMap((i) => i.ids)));
    expect(meshes.filter((id) => !listed.has(id))).toEqual(['dk_lh_unknown', 'dk_rh_unknown']);
  });

  it('names left and right apart', () => {
    for (const id of meshes.filter((id) => other(id) !== id)) expect(describeRegion(id).name).not.toBe(describeRegion(other(id)).name);
  });

  it('keeps each functional area to the parcels its name stands for', () => {
    const parts = (id: string) => [...new Set(functionIds(FUNCTIONS.find((f) => f.id === id)!).map((x) => x.replace(/^(dk|sub)_(lh|rh|left|right)_/, '').replace(/^sub_/, '')))];
    expect(parts('memory')).toEqual(['hippocampus', 'entorhinal', 'parahippocampal']);
    expect(parts('attention')).toEqual(['superiorparietal', 'inferiorparietal', 'caudalmiddlefrontal']);
    expect(parts('movement')).toEqual(['precentral', 'paracentral', 'caudate', 'putamen', 'cerebellum_cortex']);
  });

  it('points scenario moments and joining lines at real parts', () => {
    const structures = new Set(STRUCTURES.map((s) => s.id));
    for (const s of SCENARIOS) for (const n of s.nodes) for (const id of [...n.primary, ...n.supporting]) expect(structures, `${s.id}/${n.id}`).toContain(id);
    for (const a of Object.values(ANCHORS)) expect(a).toSatisfy((x: { parcel: string }) => [`dk_lh_${x.parcel}`, `sub_left_${x.parcel}`, `sub_${x.parcel}`].some((id) => known.has(id)), a.parcel);
  });
});
