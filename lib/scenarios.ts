import type { ViewDirection } from '@/engine/BrainEngine';

export interface Stage {
  label: string;
  title: string;
  text: string;
  /** Structure ids from lib/anatomy. */
  structures: string[];
  view: ViewDirection;
}

export interface Scenario {
  id: string;
  name: string;
  headline: string;
  summary: string;
  stages: Stage[];
  /** Reference ids from lib/evidence. */
  sources: string[];
}

const stage = (label: string, title: string, structures: string[], view: ViewDirection, text: string): Stage =>
  ({ label, title, structures, view, text });

export const SCENARIOS: Scenario[] = [
  {
    id: 'doomscrolling',
    name: 'Doomscrolling',
    headline: 'The doomscrolling loop',
    summary: 'Explore how reward learning and attention processes relate to repeated scrolling.',
    sources: ['schultz', 'haber', 'wood', 'corbetta', 'botvinick', 'sharma'],
    stages: [
      stage('Trigger', 'Seeking novelty', ['ventral-striatum', 'insula'], 'left',
        'A buzz, a pause or a feeling of boredom can cue checking. Reward-learning circuits are sensitive to cues that have predicted something new or interesting before.'),
      stage('Engagement', 'Engaging with content', ['ventral-striatum', 'prefrontal', 'amygdala'], 'default',
        'Feeds mix the dull with the surprising, and some items are alarming. Unpredictable outcomes keep prediction and attention processes busy, and emotional content tends to capture attention.'),
      stage('Repetition', 'The habit takes over', ['striatum', 'prefrontal'], 'right',
        'With repetition in the same context, a behaviour can be cued more directly and depend less on what you currently want. Habit research links this shift to striatal circuits.'),
      stage('Choice', 'Noticing and choosing', ['prefrontal', 'acc'], 'anterior',
        'Noticing the conflict between scrolling and your goal is a chance to redirect. Changing the context, such as moving the phone away, often works better than willpower alone.'),
    ],
  },
  {
    id: 'focus',
    name: 'Deep focus',
    headline: 'Holding one thing in mind',
    summary: 'Follow the processes that help keep attention on a chosen goal.',
    sources: ['miller', 'corbetta', 'botvinick', 'baddeley'],
    stages: [
      stage('Intention', 'Setting the goal', ['prefrontal'], 'anterior',
        'A clear goal gives control processes something to maintain. The prefrontal cortex is central to holding goals that shape what gets priority.'),
      stage('Selection', 'Directing attention', ['parietal', 'prefrontal'], 'superior',
        'Frontal and parietal areas work together to prioritise the information that matters for the task.'),
      stage('Interference', 'Resisting distraction', ['acc', 'prefrontal'], 'default',
        'When something competes for a response, the anterior cingulate is thought to signal that more control is needed.'),
      stage('Retention', 'Keeping what matters', ['hippocampus', 'prefrontal'], 'left',
        'Attending closely to material supports remembering it later. The hippocampus is essential for forming new episodic memories.'),
    ],
  },
  {
    id: 'switching',
    name: 'Task switching',
    headline: 'The cost of switching',
    summary: 'See why jumping between tasks is slower than it feels.',
    sources: ['monsell', 'rubinstein', 'miller', 'ophir'],
    stages: [
      stage('Interrupt', 'Something new arrives', ['parietal', 'thalamus'], 'superior',
        'A notification can capture attention before you decide whether it deserves it.'),
      stage('Reconfigure', 'Loading new rules', ['prefrontal', 'parietal'], 'left',
        'Changing task means updating the goal and the rules for responding. This takes measurable time.'),
      stage('Residue', 'The old task lingers', ['acc', 'prefrontal'], 'anterior',
        'Rules from the previous task can still compete with the new ones, adding errors and delay.'),
      stage('Recovery', 'Returning to work', ['prefrontal', 'hippocampus'], 'default',
        'Coming back means remembering where you were. A short note before switching makes this easier.'),
    ],
  },
  {
    id: 'sleep',
    name: 'Sleep deprivation',
    headline: 'A night without sleep',
    summary: 'Explore abilities that research finds are sensitive to sleep loss.',
    sources: ['krause', 'lim', 'yoo'],
    stages: [
      stage('Arousal', 'Pressure to sleep', ['brainstem', 'thalamus'], 'right',
        'Brainstem and thalamic systems help regulate wakefulness. After long waking, their support becomes less stable.'),
      stage('Lapses', 'Attention slips', ['prefrontal', 'parietal', 'thalamus'], 'superior',
        'Brief lapses become more frequent. Sustained attention is one of the most reliably affected abilities.'),
      stage('Emotion', 'Stronger reactions', ['amygdala', 'prefrontal'], 'default',
        'One study found larger amygdala responses to negative images, and weaker coupling with prefrontal cortex, after sleep deprivation.'),
      stage('Memory', 'Learning suffers', ['hippocampus'], 'left',
        'Sleep loss before learning is linked to poorer encoding of new memories.'),
    ],
  },
];
