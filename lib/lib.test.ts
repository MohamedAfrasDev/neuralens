import { PARTS, SOURCES, labelOf } from './part-info';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveAppearance, DEFAULT_STATE } from '../engine/state';
import { describeRegion } from '../engine/regions';
import { STRUCTURES } from './anatomy';
import { REFERENCES } from './evidence';
import { GUIDES } from './experiment-guides';
import { sequence, stroopTrials, summarise, switchTrials } from './experiments';
import { SCENARIOS } from './scenarios';

const manifest = JSON.parse(readFileSync('public/assets/brain-regions.json', 'utf8'));
const meshIds = new Set<string>(manifest.meshes.map((m: { id: string }) => m.id));

describe('content', () => {
  it('only names meshes that exist', () => {
    for (const s of STRUCTURES) for (const id of s.ids) expect(meshIds, `${s.id}: ${id}`).toContain(id);
  });
  it('covers every region except the unlabelled surface', () => {
    const covered = new Set(STRUCTURES.flatMap((s) => s.ids));
    expect([...meshIds].filter((id) => !covered.has(id) && !/unknown|ventraldc/.test(id))).toEqual([]);
  });
  it('resolves every scenario structure and source', () => {
    const structures = new Set(STRUCTURES.map((s) => s.id));
    const refs = new Set(REFERENCES.map((r) => r.id));
    for (const sc of SCENARIOS) {
      for (const id of sc.sources) expect(refs).toContain(id);
      for (const st of sc.stages) for (const id of st.structures) expect(structures).toContain(id);
    }
  });
});

describe('highlighting', () => {
  it('keeps highlighted cortex solid and shows hidden deep structures', () => {
    const s = { ...DEFAULT_STATE, cortexOpacity: 0.1, showSubcortical: false, highlightIds: ['dk_lh_insula', 'sub_left_amygdala'] };
    expect(resolveAppearance(describeRegion('dk_lh_insula'), s).opacity).toBe(1);
    expect(resolveAppearance(describeRegion('sub_left_amygdala'), s).visible).toBe(true);
  });
});

describe('experiments', () => {
  it('explains every marked area with real meshes and a source', () => {
    for (const region of GUIDES.flatMap((g) => g.regions)) {
      expect(region.ids.filter((id) => !meshIds.has(id)), region.name).toEqual([]);
      expect(region.source.doi, region.name).toMatch(/^10\./);
    }
  });
  it('balances Stroop trials', () => {
    const trials = stroopTrials(20);
    expect(trials.filter((t) => t.word === t.ink)).toHaveLength(10);
  });
  it('scores switch trials by the active rule', () => {
    for (const t of switchTrials(40)) {
      const expected = t.rule === 'number' ? t.digit % 2 === 0 : !'AEIU'.includes(t.letter);
      expect(t.answer).toBe(expected ? 1 : 0);
    }
  });
  it('never repeats a cell back to back', () => {
    const s = sequence(30, 9);
    expect(s.every((v, i) => v !== s[i - 1])).toBe(true);
  });
  it('compares medians of correct trials only', () => {
    expect(
      summarise([
        { ms: 400, correct: true, hard: false },
        { ms: 600, correct: true, hard: true },
        { ms: 50, correct: false, hard: true },
      ]),
    ).toEqual({ easy: 400, hard: 600, cost: 200, accuracy: 2 / 3 });
  });
});

describe('part information', () => {
  it('covers every mesh in the model, with at least one source each', () => {
    const file = JSON.parse(readFileSync('public/assets/isolation/manifest.json', 'utf8'));
    for (const id of Object.keys(file.regions)) {
      const info = PARTS[labelOf(id)];
      expect(info, id).toBeDefined();
      expect(info.sources.length, id).toBeGreaterThan(0);
      for (const key of info.sources) expect(SOURCES[key].doi, `${id} ${key}`).toMatch(/^10\./);
    }
  });
});
