/** The part of the app being looked at, as a URL hash, so it can be linked and reloaded. */
import { GUIDES, type ExperimentId } from './experiment-guides';
import { SCENARIOS } from './scenarios';
import { MODULES, type Module, type ScenarioMode } from './store';

export interface Route {
  module: Module;
  scenarioId?: string;
  mode?: ScenarioMode;
  experimentId?: ExperimentId;
}

const MODES: ScenarioMode[] = ['understand', 'compare', 'experiment'];

export function formatRoute({ module, scenarioId, mode, experimentId }: Route): string {
  if (module === 'scenarios') return `#/scenarios/${scenarioId}/${mode}`;
  if (module === 'experiments') return `#/experiments/${experimentId}`;
  return `#/${module}`;
}

/** Null for anything that is not one of the app's own places. */
export function parseRoute(hash: string): Route | null {
  const [, module, first, second] = hash.split('/');
  if (!hash.startsWith('#/') || !MODULES.some(([id]) => id === module)) return null;
  const route: Route = { module: module as Module };
  if (route.module === 'scenarios') {
    if (SCENARIOS.some((s) => s.id === first)) route.scenarioId = first;
    if (MODES.includes(second as ScenarioMode)) route.mode = second as ScenarioMode;
  }
  if (route.module === 'experiments' && GUIDES.some((g) => g.id === first)) route.experimentId = first as ExperimentId;
  return route;
}
