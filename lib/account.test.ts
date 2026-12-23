import { describe, expect, it } from 'vitest';
import { explain } from './account';
import { defaults } from './compare';
import { fromSaved, toSaved, union } from './saved';

describe('saved comparisons', () => {
  it('never include a lab measurement', () => {
    const values = defaults('switching');
    values.a.measured = 420;
    values.b.measured = 420;
    expect(JSON.stringify(toSaved('switching', values, undefined))).not.toContain('measured');
  });

  it('come back with the same inputs, keeping the measurement held on this device', () => {
    const values = defaults('switching');
    values.a.switches = 7;
    const local = defaults('switching');
    local.a.measured = 300;
    const restored = fromSaved(toSaved('switching', values, undefined), local)!;
    expect(restored.inputs.a.switches).toBe(7);
    expect(restored.inputs.a.measured).toBe(300);
  });

  it('hold stored numbers to the limits of the controls and ignore anything unknown', () => {
    const restored = fromSaved({ scenario_id: 'switching', inputs: { a: { switches: 1e9, extra: 1, measured: 999 }, b: {} }, paths: { a: ['nonsense'] } })!;
    expect(restored.inputs.a.switches).toBe(40);
    expect(restored.inputs.a).not.toHaveProperty('extra');
    expect(restored.inputs.a.measured).toBe(0);
    expect(restored.paths.a).not.toContain('nonsense');
  });

  it('are ignored for a scenario that does not exist', () => {
    expect(fromSaved({ scenario_id: 'gone', inputs: { a: {}, b: {} }, paths: {} })).toBeNull();
  });
});

describe('progress', () => {
  it('merges devices without repeats', () => {
    expect(union(['b', 'a'], ['a', 'c'], undefined)).toEqual(['a', 'b', 'c']);
  });
});

describe('errors', () => {
  it('says the lessons still work when the backend is unreachable', () => {
    expect(explain({ status: 0 })).toContain('lessons all still work');
    expect(explain({ status: 503 })).toContain('lessons all still work');
    expect(explain(null)).toBe('');
  });
});
