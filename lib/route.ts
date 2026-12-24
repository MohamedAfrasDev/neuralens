/** The part of the app being looked at, as a URL hash, so it can be linked and reloaded. */
import { GUIDES, type ExperimentId } from './experiment-guides';
import { FUNCTIONS, type FunctionId } from './functions';
import { SCENARIOS } from './scenarios';
import { isLifePage, isTopic } from './lifestyle/topics';
import type { LifePage } from './lifestyle/types';
import { MODULES, type Module, type ScenarioMode } from './store';

export interface Route {
  module: Module;
  scenarioId?: string;
  mode?: ScenarioMode;
  experimentId?: ExperimentId;
  lifePage?: LifePage;
  lifeTopic?: string | null;
  /** The explorer's chosen function, so a lesson or a path can point straight at it. */
  func?: FunctionId | null;
  explore?: 'function' | 'anatomy';
}

const MODES: ScenarioMode[] = ['understand', 'compare', 'experiment'];

export function formatRoute({ module, scenarioId, mode, experimentId, lifePage, lifeTopic, func, explore }: Route): string {
  if (module === 'explorer' && func && explore !== 'anatomy') return `#/explorer/${func}`;
  if (module === 'scenarios') return `#/scenarios/${scenarioId}/${mode}`;
  if (module === 'experiments') return `#/experiments/${experimentId}`;
  if (module === 'lifestyle' && lifePage && lifePage !== 'home') return `#/lifestyle/${lifePage}${lifeTopic ? `/${lifeTopic}` : ''}`;
  return `#/${module}`;
}

/** Null for anything that is not one of the app's own places. */
export function parseRoute(hash: string): Route | null {
  const [, module, first, second] = hash.split('/');
  if (!hash.startsWith('#/') || !MODULES.some(([id]) => id === module)) return null;
  const route: Route = { module: module as Module };
  if (route.module === 'explorer' && FUNCTIONS.some((f) => f.id === first)) Object.assign(route, { func: first as FunctionId, explore: 'function' });
  if (route.module === 'scenarios') {
    if (SCENARIOS.some((s) => s.id === first)) route.scenarioId = first;
    if (MODES.includes(second as ScenarioMode)) route.mode = second as ScenarioMode;
  }
  if (route.module === 'experiments' && GUIDES.some((g) => g.id === first)) route.experimentId = first as ExperimentId;
  if (route.module === 'lifestyle') {
    route.lifePage = isLifePage(first) ? first : 'home';
    route.lifeTopic = isTopic(route.lifePage, second) ? second : null;
  }
  return route;
}
