/** The one place where a lesson becomes something the brain shows. Pure, so it can be tested. */
import { isHidden } from '@/engine/state';
import type { LabBrain } from '../store';
import { system } from './systems';
import type { VisualizationDefinition } from './types';

/** How the person has chosen to look at the brain; null opacity means whatever suits the lesson. */
export interface LifeLook {
  opacity: number | null;
  atlas: boolean;
  labels: boolean;
  cut: boolean;
}
export const PLAIN_LOOK: LifeLook = { opacity: null, atlas: false, labels: true, cut: false };

export const GHOST = 0.15;

export function brainFor(visual: VisualizationDefinition, science: boolean, focus: string | null = null): LabBrain {
  const { primary, supporting = [], view } = visual;
  const all = [...primary, ...supporting];
  // Reading about one system brings it forward and steps the rest back.
  const lead = focus && all.some((id) => id === focus) ? all.filter((id) => id === focus) : primary;
  const rest = all.filter((id) => !lead.includes(id));
  return {
    view,
    labels: lead.map((id) => ({ name: science ? system(id).name : system(id).tag, ids: system(id).ids })),
    primary: lead.flatMap((id) => system(id).ids),
    supporting: rest.flatMap((id) => system(id).ids),
    relations: [],
    // The outer surface only turns to glass when something hidden has to be seen.
    opacity: all.some((id) => system(id).ids.some(isHidden)) ? GHOST : 1,
  };
}
