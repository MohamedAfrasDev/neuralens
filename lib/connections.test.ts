/** Every internal address the app offers must open the place it names. */
import { describe, expect, it } from 'vitest';
import { PATHS, RELATED } from './connections';
import { FUNCTIONS } from './functions';
import { KINDS } from './lifestyle/day';
import { TOPICS } from './lifestyle/topics';
import { formatRoute, parseRoute } from './route';

const addresses = [
  ...Object.values(RELATED).flat().map((l) => l.hash),
  ...PATHS.flatMap((p) => p.steps.map((s) => s.hash)),
  ...TOPICS.flatMap((t) => (t.links ?? []).map((l) => l.hash)),
  ...Object.values(KINDS).flatMap((k) => (k.learn ? [k.learn.hash] : [])),
];

describe('links between lessons', () => {
  it.each([...new Set(addresses)])('%s opens a real place', (hash) => {
    const route = parseRoute(hash);
    expect(route).not.toBeNull();
    const [, module, first, second] = hash.split('/');
    if (module === 'scenarios') expect([route!.scenarioId, route!.mode]).toEqual([first, second]);
    if (module === 'experiments') expect(route!.experimentId).toBe(first);
    if (module === 'explorer' && first) expect(route!.func).toBe(first);
    if (module === 'lifestyle') {
      expect(route!.lifePage).toBe(first ?? 'home');
      if (second) expect(route!.lifeTopic).toBe(second);
    }
  });

  it('connects every brain function to somewhere else', () => {
    for (const f of FUNCTIONS) expect(RELATED[f.id].length, f.id).toBeGreaterThan(1);
  });

  it('starts every journey from a question, with distinct steps and one sentence saying why', () => {
    expect(PATHS).toHaveLength(7);
    for (const p of PATHS) {
      expect(p.goal.endsWith('?')).toBe(true);
      expect(p.steps.length).toBeGreaterThanOrEqual(4);
      expect(new Set(p.steps.map((s) => s.hash)).size).toBe(p.steps.length);
      expect(p.steps[0].stage).toBe('Understand');
      for (const s of p.steps) expect(s.why.match(/[.?!](\s|$)/g), s.why).toHaveLength(1);
    }
  });

  it('ends each question with an optional reflection in the journal', () => {
    for (const p of PATHS.filter((x) => x.id !== 'anatomy')) expect(p.steps.at(-1), p.id).toMatchObject({ stage: 'Reflect', hash: '#/journal' });
  });

  it('round-trips an explorer function through the address', () => {
    expect(formatRoute({ module: 'explorer', func: 'memory', explore: 'function' })).toBe('#/explorer/memory');
    expect(formatRoute({ module: 'explorer', func: 'memory', explore: 'anatomy' })).toBe('#/explorer');
    expect(parseRoute('#/explorer/nonsense')).toEqual({ module: 'explorer' });
  });
});
