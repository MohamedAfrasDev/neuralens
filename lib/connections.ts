/**
 * How the parts of NeuraLens belong together, as data: what a brain function connects to elsewhere,
 * and a few guided paths through the same places. Only stable ids and addresses live here; every word
 * of teaching stays where it already is. A test follows every address.
 */
import type { FunctionId } from './functions';

export type LinkKind = 'Brain' | 'Story' | 'Experiment' | 'Lesson' | 'Keep a note';

export interface Link {
  kind: LinkKind;
  label: string;
  hash: string;
}

const link = (kind: LinkKind, label: string, hash: string): Link => ({ kind, label, hash });
const brain = (label: string, id: FunctionId | '') => link('Brain', label, id ? `#/explorer/${id}` : '#/explorer');
const story = (label: string, id: string, mode = 'understand') => link('Story', label, `#/scenarios/${id}/${mode}`);
const experiment = (label: string, id: string) => link('Experiment', label, `#/experiments/${id}`);
const lesson = (label: string, path: string) => link('Lesson', label, `#/lifestyle/${path}`);
const plan = link('Keep a note', 'Add something small to your plan', '#/lifestyle/plan');
const records = link('Keep a note', 'Look at your records, or write one', '#/lifestyle/progress');

/** Where each function shows up in everyday situations elsewhere in the app. */
export const RELATED: Record<FunctionId, Link[]> = {
  planning: [story('Switching between tasks', 'switching'), experiment('Task switching', 'switching'), lesson('Switching tasks', 'learn/switching')],
  memory: [experiment('Spatial memory', 'memory'), lesson('Sleep and memory', 'sleep/memory'), lesson('Active recall', 'learn/recall')],
  attention: [story('Doomscrolling', 'doomscrolling'), story('Switching between tasks', 'switching'), experiment('Attention', 'attention'), lesson('Notifications', 'focus/notifications')],
  emotion: [story('A short night', 'sleep'), lesson('What stress is', 'relax/pressure'), lesson('Guided breathing', 'relax/breathing')],
  senses: [lesson('A conversation', 'connect/conversation'), lesson('Reading', 'learn/reading')],
  movement: [experiment('Reaction time', 'reaction'), lesson('Walking', 'move/walking'), lesson('Practising a skill', 'learn/practice')],
  sleep: [story('A short night', 'sleep'), lesson('A night of stages', 'sleep/stages'), lesson('Compare sleep times', 'sleep/routine')],
};

export type PathId = 'attention' | 'memory' | 'phone' | 'sleep' | 'food-movement' | 'anatomy';

export interface LearningPath {
  id: PathId;
  /** An interest, in the learner's words. Never a symptom to assess. */
  goal: string;
  steps: Link[];
}

export const PATHS: LearningPath[] = [
  {
    id: 'attention', goal: 'I want to understand my attention',
    steps: [brain('See the parts involved in attention', 'attention'), story('Meet a distraction', 'doomscrolling'), experiment('Try the attention experiment', 'attention'), lesson('Look at notifications', 'focus/notifications'), records],
  },
  {
    id: 'memory', goal: 'I want to understand why I forget things',
    steps: [brain('See the parts involved in memory', 'memory'), lesson('Sleep and memory', 'sleep/memory'), experiment('Try the memory experiment', 'memory'), lesson('Practise remembering', 'learn/recall'), plan],
  },
  {
    id: 'phone', goal: 'I want to understand my phone habits',
    steps: [story('Follow a scrolling story', 'doomscrolling'), story('Compare two choices', 'doomscrolling', 'compare'), experiment('Try task switching', 'switching'), lesson('Endless scrolling', 'focus/scrolling'), plan],
  },
  {
    id: 'sleep', goal: 'I want to learn about sleep',
    steps: [brain('See the parts involved in sleep', 'sleep'), lesson('A night of stages', 'sleep/stages'), story('Follow a late night', 'sleep'), lesson('Compare sleep times', 'sleep/routine'), records],
  },
  {
    id: 'food-movement', goal: 'I want to see how food and movement relate to my brain',
    steps: [lesson('Follow food to the brain', 'eat/journey'), lesson('Walking', 'move/walking'), brain('See the parts involved in movement', 'movement'), lesson('A day in your brain', 'day'), plan],
  },
  {
    id: 'anatomy', goal: 'I want to explore brain anatomy',
    steps: [brain('Look around the brain', ''), brain('Parts for planning', 'planning'), brain('Parts for seeing and hearing', 'senses'), brain('Parts for movement', 'movement'), link('Brain', 'Read the research and its limits', '#/research')],
  },
];

export const pathById = (id: PathId) => PATHS.find((p) => p.id === id);
