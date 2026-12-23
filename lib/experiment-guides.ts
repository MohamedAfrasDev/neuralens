/**
 * The learning material around each experiment. Every DOI was checked against Crossref.
 * The wording is a plain-language summary and has not been reviewed by a domain expert.
 */
import type { Source } from './part-info';

export type ExperimentId = 'reaction' | 'attention' | 'memory' | 'switching';

/** What one attempt measured. */
export interface Outcome {
  stats: [string, string][];
  /** One sentence about these numbers. */
  summary: string;
  rounds?: { ms: number; kind: 'plain' | 'hard' | 'wrong' }[];
  hardLabel?: string;
}

export interface LabRegion {
  name: string;
  ids: string[];
  /** How this one area relates to this one task. */
  role: string;
  source: Source;
}

export interface Guide {
  id: ExperimentId;
  name: string;
  question: string;
  demonstrates: string;
  task: string;
  measures: string;
  regions: LabRegion[];
  research: { finding: string; source: Source }[];
  apply: string[];
  limit: string;
}

const src = (cite: string, title: string, journal: string, doi: string): Source => ({ cite, title, journal, doi });
const both = (...names: string[]) => ['lh', 'rh'].flatMap((side) => names.map((n) => `dk_${side}_${n}`));

const visual = src('Grill-Spector & Malach, 2004', 'The human visual cortex', 'Annual Review of Neuroscience', '10.1146/annurev.neuro.27.070203.144220');
const penfield = src('Penfield & Boldrey, 1937', 'Somatic motor and sensory representation in the cerebral cortex of man as studied by electrical stimulation', 'Brain', '10.1093/brain/60.4.389');
const woods = src('Woods et al., 2015', 'Factors influencing the latency of simple reaction time', 'Frontiers in Human Neuroscience', '10.3389/fnhum.2015.00131');
const lim = src('Lim & Dinges, 2010', 'A meta-analysis of the impact of short-term sleep deprivation on cognitive variables', 'Psychological Bulletin', '10.1037/a0018883');
const macdonald = src('MacDonald et al., 2000', 'Dissociating the role of the dorsolateral prefrontal and anterior cingulate cortex in cognitive control', 'Science', '10.1126/science.288.5472.1835');
const macleod = src('MacLeod, 1991', 'Half a century of research on the Stroop effect: an integrative review', 'Psychological Bulletin', '10.1037/0033-2909.109.2.163');
const corbetta = src('Corbetta & Shulman, 2002', 'Control of goal-directed and stimulus-driven attention in the brain', 'Nature Reviews Neuroscience', '10.1038/nrn755');
const curtis = src("Curtis & D'Esposito, 2003", 'Persistent activity in the prefrontal cortex during working memory', 'Trends in Cognitive Sciences', '10.1016/S1364-6613(03)00197-9');
const kessels = src('Kessels et al., 2000', 'The Corsi Block-Tapping Task: standardization and normative data', 'Applied Neuropsychology', '10.1207/S15324826AN0704_8');
const cowan = src('Cowan, 2001', 'The magical number 4 in short-term memory: a reconsideration of mental storage capacity', 'Behavioral and Brain Sciences', '10.1017/S0140525X01003922');
const kim = src('Kim et al., 2012', 'Domain general and domain preferential brain regions associated with different types of task switching: a meta-analysis', 'Human Brain Mapping', '10.1002/hbm.21199');
const monsell = src('Monsell, 2003', 'Task switching', 'Trends in Cognitive Sciences', '10.1016/S1364-6613(03)00028-7');
const rubinstein = src('Rubinstein, Meyer & Evans, 2001', 'Executive control of cognitive processes in task switching', 'J. Exp. Psychology: Human Perception and Performance', '10.1037/0096-1523.27.4.763');

export const GUIDES: Guide[] = [
  {
    id: 'reaction',
    name: 'Reaction time',
    question: 'How long does it take to see something and respond?',
    demonstrates: 'Even the simplest response takes time: the light has to be seen, noticed and turned into a movement.',
    task: 'A panel lights up after a random wait. Tap it or press space as fast as you can. Five rounds.',
    measures: 'The time from the light appearing to your press, including delay from your screen and input device.',
    regions: [
      { name: 'Primary visual cortex', ids: both('pericalcarine'), role: 'The first cortical area to receive what you see, here the change in the panel.', source: visual },
      { name: 'Primary motor cortex', ids: both('precentral'), role: 'Sends the command that moves your finger. Each side mainly controls the opposite hand.', source: penfield },
    ],
    research: [
      { finding: 'Simple reaction time changes with age, the hardware used and how the test is set up, so single scores are hard to compare.', source: woods },
      { finding: 'Short-term sleep loss has some of its clearest effects on simple sustained attention: responses slow and lapses grow.', source: lim },
    ],
    apply: [
      'A response is never instant. In traffic or sport, the time to notice comes before the time to act.',
      'If you are short of sleep, expect slower responses and occasional misses, even if you feel alert.',
      'Compare your own runs under similar conditions. The pattern tells you more than one number.',
    ],
    limit: 'Five rounds in a browser cannot measure alertness, health or driving ability.',
  },
  {
    id: 'attention',
    name: 'Attention',
    question: 'Can you ignore something you cannot help reading?',
    demonstrates: 'The Stroop effect: a practised habit, reading, competes with the goal of naming the ink colour.',
    task: 'Colour words appear in coloured ink. Choose the ink colour and ignore the word. 20 rounds, half of them conflicting.',
    measures: 'Your response time when word and ink match, when they conflict, and your accuracy.',
    regions: [
      { name: 'Dorsolateral prefrontal cortex', ids: both('rostralmiddlefrontal'), role: 'Associated with holding the rule “name the ink” in place. Shown here by an approximate atlas region.', source: macdonald },
      { name: 'Anterior cingulate', ids: both('caudalanteriorcingulate'), role: 'Associated with registering that two responses are competing.', source: macdonald },
    ],
    research: [
      { finding: 'In a brain-imaging study of the Stroop task, the dorsolateral prefrontal cortex was more active while preparing to name colours, and the anterior cingulate while responding to conflicting trials.', source: macdonald },
      { finding: 'Interference from the word is one of the most widely repeated findings in attention research.', source: macleod },
    ],
    apply: [
      'Well-practised responses start on their own. Acting against one takes extra time and effort.',
      'Removing a competing cue, such as a visible notification, is often easier than ignoring it.',
      'When accuracy matters and signals conflict, slow down.',
    ],
    limit: 'This score is not a test of attention disorders or of intelligence.',
  },
  {
    id: 'memory',
    name: 'Memory',
    question: 'How many places can you hold in mind, in order?',
    demonstrates: 'Short-term spatial memory is limited. The task is a screen version of the Corsi block-tapping test.',
    task: 'Squares light up one at a time. Repeat the order. The sequence grows until you miss.',
    measures: 'The longest sequence you repeated correctly in this attempt.',
    regions: [
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with keeping attention on locations in space, here the squares to revisit.', source: corbetta },
      { name: 'Caudal middle frontal cortex', ids: both('caudalmiddlefrontal'), role: 'Activity in this part of the prefrontal cortex is linked to maintaining information after it has disappeared.', source: curtis },
    ],
    research: [
      { finding: 'Block-tapping span is a long-standing measure of visuospatial short-term memory.', source: kessels },
      { finding: 'Without rehearsal or grouping, people hold only a few separate items at once, often around four.', source: cowan },
    ],
    apply: [
      'Write down or photograph steps you must follow in order instead of holding them all.',
      'Group items into meaningful chunks to remember more.',
      'When explaining something, give a few points at a time.',
    ],
    limit: 'This is not a memory assessment. It does not test long-term memory, which relies on other systems such as the hippocampus.',
  },
  {
    id: 'switching',
    name: 'Task switching',
    question: 'What does it cost to change what you are doing?',
    demonstrates: 'The switch cost: responses are usually slower just after the rule changes.',
    task: 'Each screen shows a number and a letter. Follow whichever rule is named. 24 rounds.',
    measures: 'Your response time when the rule repeats, when it switches, and your accuracy.',
    regions: [
      { name: 'Inferior frontal junction (approximate)', ids: both('parsopercularis'), role: 'Associated with updating which rule applies. The atlas has no exact label for it, so the neighbouring pars opercularis is shown.', source: kim },
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with re-directing attention to the information the new rule needs.', source: kim },
    ],
    research: [
      { finding: 'Switching slows responses and adds errors, and preparation reduces the cost without fully removing it.', source: monsell },
      { finding: 'The time cost grows with the complexity of the rules being switched between.', source: rubinstein },
    ],
    apply: [
      'Rapidly alternating between tasks has a price each time you change.',
      'Batch similar work, and check messages at chosen times rather than on every alert.',
      'If you must switch, note where you stopped so restarting is easier.',
    ],
    limit: 'A laboratory-style switch cost does not measure how well you multitask in daily life.',
  },
];
