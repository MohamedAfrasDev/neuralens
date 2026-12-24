/**
 * Ways into the anatomy by what a person does. Each entry is a group of parts whose entries in
 * PARTS already describe a role in it, with the research listed there. None of these groups is
 * the only thing the brain uses for that job, and nothing here is measured activity.
 */
import type { IconName } from '@/components/icons';

export type FunctionId = 'planning' | 'memory' | 'attention' | 'emotion' | 'senses' | 'movement' | 'sleep';

const cortex = (...names: string[]) => names.flatMap((n) => [`dk_lh_${n}`, `dk_rh_${n}`]);
const deep = (...names: string[]) => names.flatMap((n) => [`sub_left_${n}`, `sub_right_${n}`]);

export interface Group {
  /** Plain words shown beside the brain. */
  tag: string;
  /** The anatomical name of the group. */
  name: string;
  /** What these parts add, in one sentence. */
  role: string;
  ids: string[];
  /** Set where the atlas parcels shown are larger or smaller than the area named. */
  approx?: string;
}

export interface BrainFunction {
  id: FunctionId;
  /** One everyday moment that uses it. An illustration, not a test of anyone. */
  example: string;
  title: string;
  /** Short form for the landing page. */
  short: string;
  icon: IconName;
  question: string;
  plain: string;
  groups: Group[];
  /** Camera direction in degrees; -90 looks from the left side. */
  view: { azimuth: number; elevation: number };
  /** Ghost the outer surface so parts inside can be seen. */
  ghost: boolean;
}

const g = (tag: string, name: string, role: string, ids: string[], approx?: string): Group => ({ tag, name, role, ids, approx });

export const FUNCTIONS: BrainFunction[] = [
  {
    id: 'planning',
    example: 'working out what to pack before a trip.', title: 'Thinking and planning', short: 'Planning', icon: 'target',
    question: 'How do I plan and decide?',
    plain: 'Your brain helps you hold a goal in mind and decide what to do next.',
    groups: [
      g('Holding a goal', 'Prefrontal cortex', 'Helps keep goals and rules in mind.', cortex('superiorfrontal', 'rostralmiddlefrontal', 'frontalpole'), 'three frontal parcels stand for a larger region.'),
      g('Noticing a clash', 'Anterior cingulate', 'Helps notice when two choices pull different ways.', cortex('caudalanteriorcingulate')),
    ],
    view: { azimuth: -130, elevation: 22 }, ghost: false,
  },
  {
    id: 'memory',
    example: 'recalling something you learned in class.', title: 'Learning and memory', short: 'Memory', icon: 'book',
    question: 'How do I remember things?',
    plain: 'Your brain helps you learn new things and remember information.',
    groups: [
      g('New memories', 'Hippocampus', 'Essential for laying down new memories.', deep('hippocampus')),
      g('Gateway', 'Entorhinal cortex', 'The main way in and out of the hippocampus.', cortex('entorhinal')),
      g('Setting', 'Parahippocampal gyrus', 'Helps remember where something happened.', cortex('parahippocampal')),
    ],
    view: { azimuth: -90, elevation: -4 }, ghost: true,
  },
  {
    id: 'attention',
    example: 'looking for a friend in a crowd.', title: 'Paying attention', short: 'Attention', icon: 'pointer',
    question: 'How do I concentrate?',
    plain: 'Your brain helps you point your attention at one thing and notice others.',
    groups: [
      g('Pointing attention', 'Superior and inferior parietal', 'Help guide attention and shift it.', cortex('superiorparietal', 'inferiorparietal')),
      g('Choosing a target', 'Caudal middle frontal', 'Helps direct gaze and attention to what you chose.', cortex('caudalmiddlefrontal'), 'the area that directs gaze is only part of this parcel.'),
    ],
    view: { azimuth: -55, elevation: 40 }, ghost: false,
  },
  {
    id: 'emotion',
    example: 'feeling your heart race before you speak to a group.', title: 'Emotions', short: 'Emotions', icon: 'message',
    question: 'How do I experience emotions?',
    plain: 'Your brain helps you notice what matters to you and how you feel about it.',
    groups: [
      g('What matters', 'Amygdala', 'Helps detect events that feel important.', deep('amygdala')),
      g('Body signals', 'Insula', 'Brings signals from inside the body into awareness.', cortex('insula')),
      g('Managing feelings', 'Front of the cingulate', 'Helps regulate emotional responses.', cortex('rostralanteriorcingulate')),
    ],
    view: { azimuth: -105, elevation: 6 }, ghost: true,
  },
  {
    id: 'senses',
    example: 'watching a bus arrive and hearing it stop.', title: 'Seeing and hearing', short: 'Seeing and hearing', icon: 'speaker',
    question: 'How do I see and hear?',
    plain: 'Your brain turns signals from your eyes and ears into things you recognise.',
    groups: [
      g('Seeing', 'Occipital lobe', 'The main site of early visual processing.', cortex('pericalcarine', 'cuneus', 'lingual', 'lateraloccipital')),
      g('Recognising', 'Fusiform gyrus', 'Helps recognise faces and written words.', cortex('fusiform')),
      g('Hearing', 'Auditory cortex', 'Helps make sense of sounds and speech.', cortex('transversetemporal', 'superiortemporal'), 'the superior temporal parcel holds much more than hearing areas.'),
    ],
    view: { azimuth: -55, elevation: 6 }, ghost: false,
  },
  {
    id: 'movement',
    example: 'catching a ball.', title: 'Movement', short: 'Movement', icon: 'return',
    question: 'How does my brain help me move?',
    plain: 'Your brain plans movements, sends them out and keeps them smooth.',
    groups: [
      g('Sending the move', 'Motor cortex', 'Carries out movements you choose.', cortex('precentral', 'paracentral')),
      g('Practised actions', 'Basal ganglia', 'Help select movements and build habits.', deep('caudate', 'putamen'), 'shows two of the basal ganglia, not all of them.'),
      g('Balance and timing', 'Cerebellum', 'Helps with balance, timing and correction.', deep('cerebellum_cortex')),
    ],
    view: { azimuth: -70, elevation: 28 }, ghost: true,
  },
  {
    id: 'sleep',
    example: 'feeling drowsy late at night and waking in the morning.', title: 'Sleep', short: 'Sleep', icon: 'moon',
    question: 'What happens when I sleep?',
    plain: 'Your brain moves between being awake and asleep, again and again.',
    groups: [
      g('Awake and asleep', 'Brain stem', 'Helps regulate sleeping and waking.', ['sub_brain_stem'], 'the sleep and waking cell groups are tiny parts of the brain stem.'),
      g('Alertness', 'Thalamus', 'Supports alertness and sleep.', deep('thalamus_proper')),
      g('Daily rhythm', 'Ventral diencephalon', 'Includes the hypothalamus region, which helps set sleep cycles.', deep('ventraldc'), 'the hypothalamus is a small part of this piece of the atlas.'),
    ],
    view: { azimuth: -90, elevation: 2 }, ghost: true,
  },
];

export const functionById = (id: FunctionId) => FUNCTIONS.find((f) => f.id === id)!;
export const functionIds = (f: BrainFunction) => f.groups.flatMap((x) => x.ids);

/** The four offered on the landing page. */
export const LANDING_FUNCTIONS: FunctionId[] = ['attention', 'memory', 'planning', 'senses'];

/** For each source label: what it helps with, and an everyday moment that uses it among other parts. */
export const EVERYDAY: Record<string, [simple: string, example: string]> = {
  superiorfrontal: ['Helps you plan and hold information in mind.', 'Keeping a shopping list in your head.'],
  rostralmiddlefrontal: ['Helps you keep a goal in mind.', 'Following the steps of a recipe.'],
  caudalmiddlefrontal: ['Helps you choose where to look and what to do.', 'Looking for a friend in a crowd.'],
  parsopercularis: ['Helps with speaking and stopping an action.', 'Stopping yourself just before you interrupt.'],
  parstriangularis: ['Helps you find the right word.', 'Choosing how to word a message.'],
  parsorbitalis: ['Helps you get the meaning of words.', 'Working out what a story means.'],
  lateralorbitofrontal: ['Helps you learn when a choice stops paying off.', 'Trying a different route after a delay.'],
  medialorbitofrontal: ['Helps you weigh how much you like something.', 'Picking which snack to have.'],
  precentral: ['Sends the signals for movements you choose.', 'Picking up a cup.'],
  paracentral: ['Helps you move and feel your legs and feet.', 'Kicking a ball.'],
  frontalpole: ['Helps you keep one goal waiting while you do another.', 'Remembering to call back after finishing a task.'],
  superiorparietal: ['Helps guide your hands and attention in space.', 'Reaching for a door handle.'],
  inferiorparietal: ['Helps bring words, senses and memories together.', 'Reading a number and knowing how big it is.'],
  supramarginal: ['Helps with speech sounds and where your limbs are.', 'Repeating a new name to yourself.'],
  postcentral: ['Receives touch and body position signals.', 'Feeling for a key in your pocket.'],
  precuneus: ['Helps you picture places and past events.', 'Imagining your walk home.'],
  superiortemporal: ['Helps you make sense of sounds and speech.', 'Following someone talking to you.'],
  middletemporal: ['Helps connect words with what they mean.', 'Hearing “dog” and knowing what it is.'],
  inferiortemporal: ['Helps you recognise what you see.', 'Telling an apple from a ball.'],
  bankssts: ['Helps put together what you see and hear.', 'Watching a face while someone speaks.'],
  fusiform: ['Helps you recognise faces and words.', 'Spotting your own name in a list.'],
  transversetemporal: ['The first stop for sound in the cortex.', 'Hearing a doorbell.'],
  entorhinal: ['A gateway for memory and finding your way.', 'Recalling how you got somewhere.'],
  temporalpole: ['Helps with knowledge about people.', 'Remembering who someone is.'],
  parahippocampal: ['Helps you recognise and remember places.', 'Knowing you are back in your old street.'],
  lateraloccipital: ['Helps you see the shape of things.', 'Recognising a chair from any side.'],
  lingual: ['Helps process what you see, including colour.', 'Noticing a red light.'],
  cuneus: ['Handles early signals from your eyes.', 'Seeing the step below you.'],
  pericalcarine: ['The first stop for sight in the cortex.', 'Seeing the edge of a page.'],
  rostralanteriorcingulate: ['Helps manage emotional reactions.', 'Calming yourself before replying.'],
  caudalanteriorcingulate: ['Helps you notice mistakes and clashes.', 'Catching a wrong turn.'],
  posteriorcingulate: ['Takes part in daydreaming and remembering.', 'Letting your mind wander on a bus.'],
  isthmuscingulate: ['Helps you use landmarks to find your way.', 'Turning left at the familiar shop.'],
  insula: ['Helps you notice signals from your body.', 'Realising you are hungry.'],
  thalamus_proper: ['Passes most sense signals on to the cortex.', 'Waking up when someone says your name.'],
  caudate: ['Helps you choose actions and learn from results.', 'Getting better at a game with practice.'],
  putamen: ['Helps repeated movements become habits.', 'Typing without looking for each key.'],
  accumbens_area: ['Helps you learn what is worth seeking.', 'Looking forward to a favourite meal.'],
  pallidum: ['Helps decide which movements go ahead.', 'Starting to walk smoothly.'],
  hippocampus: ['Helps you form new memories.', 'Remembering something you learned in class.'],
  amygdala: ['Helps you react to things that feel important.', 'Jumping at a sudden loud bang.'],
  ventraldc: ['Includes areas that help with hunger, warmth and sleep.', 'Feeling thirsty on a hot day.'],
  cerebellum_cortex: ['Helps with balance, timing and smooth movement.', 'Riding a bike.'],
  cerebellum_white_matter: ['Carries signals in and out of the cerebellum.', 'Adjusting your step on uneven ground.'],
  brain_stem: ['Helps control breathing, heartbeat and waking.', 'Breathing while you sleep.'],
};
