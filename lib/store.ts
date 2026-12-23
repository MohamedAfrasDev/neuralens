/** Shared viewer and lab state. */
import { create } from 'zustand';
import type { RegionInfo, ViewState } from '@/engine/state';
import { DEFAULT_STATE } from '@/engine/state';
import type { PatternId, TimelineView, Values } from '@/lib/compare';
import type { ExperimentId, Outcome } from '@/lib/experiment-guides';
import type { RelationId } from '@/lib/relations';
import type { Moved } from '@/lib/routine';
import type { SystemId } from '@/lib/systems';
import type { FunctionId } from '@/lib/functions';
import type { BrainEngine, LoadReport, Pose, SectionStatus, ViewDirection } from '@/engine/BrainEngine';
import type { LifePage } from '@/lib/lifestyle/types';
import { PLAIN_LOOK, type LifeLook } from '@/lib/lifestyle/visual';

export type Module = 'explorer' | 'scenarios' | 'lifestyle' | 'experiments' | 'research' | 'journal';
export type ScenarioMode = 'understand' | 'compare' | 'experiment';
/** Each with a short name for narrow windows and a fuller one where there is room. */
export const MODULES: [Module, string, string][] = [
  ['explorer', 'Brain', 'Explore the brain'],
  ['scenarios', 'Habits', 'Understand habits'],
  ['lifestyle', 'Lifestyle', 'Lifestyle'],
  ['experiments', 'Experiments', 'Try experiments'],
  ['research', 'Research', 'The science'],
  ['journal', 'Journal', 'My journal'],
];

export interface LabBrain {
  view: ViewDirection | Pose;
  labels: { name: string; ids: string[] }[];
  primary: string[];
  supporting: string[];
  relations: RelationId[];
  /** How solid the outer surface is; the Cognitive Lab always looks inside. */
  opacity?: number;
}

/** What the two comparison brains mark, when a module supplies its own. */
export type SideMarks = Record<PatternId, { primary: string[]; supporting: string[] }>;

interface Store {
  module: Module;
  /** True once the scroll story has finished and the laboratory is usable. */
  lab: boolean;
  /** The explorer's own view. Other modules derive theirs, so this survives switching. */
  view: ViewState;
  /** Structure chosen from the anatomy list. */
  structureId: string | null;
  /** The explorer opens by what the brain does; anatomical names are the second way in. */
  explore: 'function' | 'anatomy';
  func: FunctionId | null;
  /** Which part of the landing story is on screen, and the function picked there. */
  chapter: number;
  preview: FunctionId | null;
  scenarioId: string;
  /** Nodes visited in each scenario, this visit. */
  paths: Record<string, string[]>;
  /** Paths the person chose to use in place of the example ones. */
  ownPatterns: Record<string, Partial<Record<PatternId, string[]>>>;
  experimentId: ExperimentId;
  /** A timed trial is running, so the brain stops drawing. */
  testing: boolean;
  mode: ScenarioMode;
  /** Region picked while reading a scenario. */
  inspectId: string | null;
  /** Brain system picked beside a routine over days. */
  system: SystemId | null;
  /** Freed time the person has given a purpose, per scenario. */
  moved: Record<string, Moved>;
  /** Adds anatomical names, mechanisms and research to every screen. Plain words stay the default. */
  science: boolean;
  network: boolean;
  activeLink: RelationId | null;
  /** Cortex opacity in the scenario views. */
  cortex: number;
  timeline: { view: TimelineView; position: number; playing: boolean; speed: number; linked: boolean };
  /** Inputs per scenario; missing means the defaults. */
  values: Record<string, Record<PatternId, Values>>;
  /** Elements the two comparison brains are drawn into. */
  slots: Partial<Record<PatternId, HTMLElement>>;
  /** Where in the Lifestyle Lab the person is, and which lesson is open there. */
  lifePage: LifePage;
  lifeTopic: string | null;
  lifeLook: LifeLook;
  lifeMarks: SideMarks | null;
  /** What the Cognitive Lab or the Lifestyle Lab is explaining on the brain, or nothing marked. */
  labBrain: LabBrain | null;
  /** Latest result of each experiment, kept until the page is closed. */
  outcomes: Partial<Record<ExperimentId, Outcome>>;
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
  explore: 'function',
  func: null,
  chapter: 0,
  preview: null,
  scenarioId: 'doomscrolling',
  paths: {},
  ownPatterns: {},
  experimentId: 'switching',
  testing: false,
  mode: 'understand',
  inspectId: null,
  system: null,
  moved: {},
  science: false,
  network: true,
  activeLink: null,
  cortex: 0.14,
  timeline: { view: 'session', position: 0, playing: false, speed: 1, linked: true },
  values: {},
  slots: {},
  lifePage: 'home',
  lifeTopic: null,
  lifeLook: PLAIN_LOOK,
  lifeMarks: null,
  labBrain: null,
  outcomes: {},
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
