/** Shared viewer and lab state. */
import { create } from 'zustand';
import type { RegionInfo, ViewState } from '@/engine/state';
import { DEFAULT_STATE } from '@/engine/state';
import type { BrainEngine, LoadReport, SectionStatus } from '@/engine/BrainEngine';

export type Module = 'explorer' | 'scenarios' | 'experiments' | 'research';
export const MODULES: [Module, string][] = [
  ['explorer', 'Explorer'],
  ['scenarios', 'Scenarios'],
  ['experiments', 'Experiments'],
  ['research', 'Research'],
];

interface Store {
  module: Module;
  /** True once the scroll story has finished and the laboratory is usable. */
  lab: boolean;
  /** The explorer's own view. Other modules derive theirs, so this survives switching. */
  view: ViewState;
  /** Structure chosen from the anatomy list. */
  structureId: string | null;
  scenarioId: string;
  stage: number;
  /** Structures lit while an experiment is open. */
  experimentStructures: string[];
  /** The live renderer, for the few things that are commands and not state. */
  engine: BrainEngine | null;
  regions: RegionInfo[];
  report: LoadReport | null;
  status: string;
  error: string | null;
  section: { status: SectionStatus; message?: string };
  /** Regions the current cross-section passes through. */
  cut: string[];
  set: (partial: Partial<Store>) => void;
  patch: (partial: Partial<ViewState>) => void;
}

export const useLab = create<Store>()((set) => ({
  module: 'explorer',
  lab: false,
  view: DEFAULT_STATE,
  structureId: null,
  scenarioId: 'doomscrolling',
  stage: 0,
  experimentStructures: ['prefrontal', 'parietal'],
  engine: null,
  regions: [],
  report: null,
  status: 'Starting',
  error: null,
  section: { status: 'idle' },
  cut: [],
  set: (partial) => set(partial),
  patch: (partial) => set((s) => ({ view: { ...s.view, ...partial } })),
}));
