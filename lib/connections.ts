/**
 * How the parts of NeuraLens belong together, as data: what a brain function connects to elsewhere,
 * and the guided journeys through the same places. Only stable ids and addresses live here; every word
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

export type PathId = 'attention' | 'phone' | 'memory' | 'sleep' | 'movement' | 'food' | 'anatomy';

/** The order a journey goes in. A journey may leave a stage out where the app has nothing honest for it. */
export const STAGES = ['Understand', 'Experience', 'Experiment', 'Apply', 'Reflect'] as const;
export type Stage = (typeof STAGES)[number];

export interface Step extends Link {
  stage: Stage;
  /** One sentence on why this step is here. */
  why: string;
}

export interface LearningPath {
  id: PathId;
  /** An everyday question, in the learner's words. Never a symptom to assess. */
  goal: string;
  steps: Step[];
}

const step = (stage: Stage, to: Link, why: string): Step => ({ ...to, stage, why });
const reflect = step('Reflect', link('Keep a note', 'Note what you noticed', '#/journal'), 'You can write down one thing you noticed, or skip this.');
const plan = (why: string) => step('Apply', link('Keep a note', 'Choose something small to try', '#/lifestyle/plan'), why);

export const PATHS: LearningPath[] = [
  {
    id: 'attention', goal: 'Why do I get distracted?',
    steps: [
      step('Understand', brain('Parts that help you pay attention', 'attention'), 'Several brain areas work together to keep your attention somewhere, so meet them first.'),
      step('Experience', story('A distraction while you study', 'focus'), 'Choose what happens when something interrupts you, and see what follows.'),
      step('Experiment', experiment('The interruption activity', 'focus'), 'Try a short search with and without interruptions, and see your own numbers.'),
      step('Apply', lesson('Quieter notifications', 'focus/notifications'), 'Pick a practical way to be interrupted less.'),
      reflect,
    ],
  },
  {
    id: 'phone', goal: 'Why is it so hard to stop scrolling?',
    steps: [
      step('Understand', brain('Parts that help you keep to a goal', 'planning'), 'Stopping means holding on to what you meant to do.'),
      step('Experience', story('A scrolling story', 'doomscrolling'), 'Make the choices in an everyday scrolling moment.'),
      step('Experiment', experiment('Changing between tasks', 'switching'), 'Feel what it takes to change from one rule to another.'),
      step('Apply', lesson('Endless scrolling', 'focus/scrolling'), 'See small changes that make stopping easier.'),
      reflect,
    ],
  },
  {
    id: 'memory', goal: 'Why do I forget things?',
    steps: [
      step('Understand', brain('Parts involved in memory', 'memory'), 'Remembering uses more than one part of the brain.'),
      step('Experiment', experiment('Remembering places', 'memory'), 'See how many steps you can hold in mind right now.'),
      step('Understand', lesson('Sleep and memory', 'sleep/memory'), 'Sleep is one of the things that helps new memories last.'),
      step('Apply', lesson('Practise remembering', 'learn/recall'), 'Try recalling something instead of reading it again.'),
      reflect,
    ],
  },
  {
    id: 'sleep', goal: 'Why do I feel tired when I don’t sleep enough?',
    steps: [
      step('Understand', brain('Parts involved in sleep and waking', 'sleep'), 'Deep parts of the brain help switch between being awake and asleep.'),
      step('Understand', lesson('A night of sleep', 'sleep/stages'), 'A night moves through different kinds of sleep.'),
      step('Experience', story('A late night', 'sleep'), 'Follow what a short night can change the next day.'),
      step('Experiment', experiment('Reaction time', 'reaction'), 'Try it however you feel today, and never stay up late to compare.'),
      step('Apply', lesson('Sleep times', 'sleep/routine'), 'See how small changes to bedtime add up.'),
      reflect,
    ],
  },
  {
    id: 'movement', goal: 'How does exercise help my brain?',
    steps: [
      step('Understand', brain('Parts that help you move', 'movement'), 'Moving your body is something your brain does too.'),
      step('Understand', lesson('What a walk involves', 'move/walking'), 'See what happens during a walk and what research has measured.'),
      step('Experience', lesson('A day with movement in it', 'day'), 'See where moving fits among everything else in a day.'),
      plan('Choose a kind of movement that suits your body, however small.'),
      reflect,
    ],
  },
  {
    id: 'food', goal: 'What does food have to do with my brain?',
    steps: [
      step('Understand', lesson('From food to brain', 'eat/journey'), 'Food is broken down before anything from it can reach the brain.'),
      step('Experience', lesson('Build a meal', 'eat/meal'), 'Choose foods and follow what is in them.'),
      plan('Pick something small and realistic, with no diet rules.'),
      reflect,
    ],
  },
  {
    id: 'anatomy', goal: 'What are the parts of my brain?',
    steps: [
      step('Understand', brain('Look around the brain', ''), 'Start with the whole brain before its parts.'),
      step('Understand', brain('Parts for planning', 'planning'), 'These help you hold a goal and choose.'),
      step('Understand', brain('Parts for seeing and hearing', 'senses'), 'These take in what is around you.'),
      step('Understand', brain('Parts for movement', 'movement'), 'These help you move and keep your balance.'),
      step('Understand', link('Brain', 'The research and its limits', '#/research'), 'Check where this comes from and what is not known.'),
    ],
  },
];

export const pathById = (id: PathId) => PATHS.find((p) => p.id === id);
