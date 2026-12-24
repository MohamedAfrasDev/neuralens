/** The Lifestyle Lab's content model. Content is data checked by tests; screens only read it. */
import type { Pose, ViewDirection } from '@/engine/BrainEngine';
import type { ExperimentId } from '../experiment-guides';
import type { SystemId } from './systems';

export type CategoryId = 'move' | 'eat' | 'drink' | 'sleep' | 'relax' | 'learn' | 'connect' | 'focus';
export type LifePage = 'home' | CategoryId | 'day' | 'compare' | 'plan' | 'progress';

/** Which systems a lesson lights and where it is seen from. The controller turns this into view state. */
export interface VisualizationDefinition {
  primary: SystemId[];
  supporting?: SystemId[];
  view: ViewDirection | Pose;
}

export interface LifestyleCategory {
  id: CategoryId;
  name: string;
  /** One line for the contents page. */
  short: string;
  question: string;
  visual: VisualizationDefinition;
}

/** One link in an explanation. Every one names the claim that supports it. */
export interface BiologicalMechanism {
  title: string;
  simple: string;
  science: string;
  claim: string;
}

/** A published measurement at one point in time. Nothing is drawn between two of them. */
export interface ResearchMilestone {
  /** 'soon' is during or just after one session; 'later' is weeks to months. */
  scale: 'soon' | 'later';
  when: string;
  claim: string;
}

export type Widget =
  | 'foods' | 'journey' | 'meal' | 'thirst' | 'stages' | 'clock' | 'sleep-memory' | 'sleep-routine'
  | 'breathing' | 'break' | 'next-step' | 'recall' | 'spacing' | 'skill' | 'reading' | 'new-skill' | 'checks' | 'timer'
  | `story:${string}`;

export type MicroScene = 'synapse' | 'vessel' | 'barrier' | 'membrane' | 'loop' | 'stress' | 'practice' | 'digestion' | 'absorption' | 'gut' | 'neuron' | 'transport';

/** Something a person does, and what it has to do with the brain. */
export interface ActivityDefinition {
  id: string;
  category: CategoryId;
  name: string;
  icon: string;
  headline: string;
  simple: string;
  visual: VisualizationDefinition;
  mechanisms: BiologicalMechanism[];
  scene?: MicroScene;
  milestones?: ResearchMilestone[];
  /** Further claims for the research layer. */
  claims?: string[];
  widget?: Widget;
  strategies: string[];
  /** Shown in every mode. */
  limits: string[];
  /** Places elsewhere in NeuraLens that carry this on. */
  links?: { label: string; hash: string }[];
}

export interface PracticalStrategy {
  id: string;
  category: CategoryId;
  title: string;
  instruction: string;
  why: string;
  claim: string;
}

export interface ExperimentConnection {
  experiment: ExperimentId;
  category: CategoryId;
  topic: string;
  why: string;
  limit: string;
}
