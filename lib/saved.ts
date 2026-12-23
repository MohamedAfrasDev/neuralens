/** What an account may store about a comparison, and how a stored one is read back. */
import { change, COMPARISONS, defaults, type PatternId, type Values } from './compare';
import { validPath } from './graph';
import { scenarioById, SCENARIOS } from './scenarios';

/** Experiment measurements. They stay in this browser. */
const PRIVATE = new Set(['measured']);
const SIDES: PatternId[] = ['a', 'b'];

export type Inputs = Record<PatternId, Values>;
export type Paths = Partial<Record<PatternId, string[]>>;

export interface SavedComparison {
  scenario_id: string;
  inputs: Inputs;
  paths: Paths;
}

export function toSaved(scenarioId: string, values: Inputs | undefined, paths: Paths | undefined): SavedComparison {
  const own = values ?? defaults(scenarioId);
  const strip = (v: Values) => Object.fromEntries(Object.entries(v).filter(([key]) => !PRIVATE.has(key)));
  return { scenario_id: scenarioId, inputs: { a: strip(own.a), b: strip(own.b) }, paths: paths ?? {} };
}

/**
 * Null when the scenario no longer exists. Otherwise every number passes through the same limits as
 * the controls, and `current` keeps anything that was never uploaded.
 */
export function fromSaved(saved: SavedComparison, current?: Inputs): { inputs: Inputs; paths: Paths } | null {
  const id = saved.scenario_id;
  if (!SCENARIOS.some((s) => s.id === id) || !COMPARISONS[id]) return null;
  const inputs = current ?? defaults(id);
  const paths: Paths = {};
  for (const side of SIDES) {
    let values = { ...inputs[side] };
    for (const { key } of COMPARISONS[id].params) {
      const wanted = saved.inputs?.[side]?.[key];
      if (!PRIVATE.has(key) && typeof wanted === 'number' && Number.isFinite(wanted)) values = change(id, values, key, wanted);
    }
    inputs[side] = values;
    const path = saved.paths?.[side];
    if (Array.isArray(path)) paths[side] = validPath(scenarioById(id), path);
  }
  return { inputs: { a: inputs.a, b: inputs.b }, paths };
}

export const union = (...lists: (readonly string[] | undefined)[]) => [...new Set(lists.flatMap((l) => l ?? []))].sort();
