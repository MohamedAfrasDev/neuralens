/**
 * The learning material around each experiment. Every DOI was checked against Crossref.
 * The wording is a plain-language summary and has not been reviewed by a domain expert.
 */
import type { Source } from './part-info';
import type { RelationId } from './relations';
import type { ConditionResult } from './trials';

export type ExperimentId = 'reaction' | 'attention' | 'memory' | 'switching' | 'focus';

/** What one attempt measured. */
export interface Outcome {
  stats: [string, string][];
  /** One sentence about these numbers. */
  summary: string;
  rounds?: { ms: number; kind: 'plain' | 'hard' | 'wrong' }[];
  hardLabel?: string;
  /** Condition by condition, for the block designs. */
  conditions?: ConditionResult[];
  /** How many trials were left out, and why. */
  excluded?: string;
  /** The one number that can be compared between your own attempts. */
  value?: { label: string; ms: number };
  trials?: { condition: string; ms: number | null; correct: boolean; excluded: string | null }[];
  note?: string;
  cautions?: string[];
}

export interface LabRegion {
  name: string;
  ids: string[];
  /** How this one area relates to this one task. */
  role: string;
  source: Source;
  /** Relationships added when this area is introduced. */
  relations?: RelationId[];
}

export interface Guide {
  id: ExperimentId;
  name: string;
  /** Rough time to complete. */
  minutes: string;
  /** The scenario that puts this in everyday terms. */
  scenario: string;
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
const miller = src('Miller & Cohen, 2001', 'An integrative theory of prefrontal cortex function', 'Annual Review of Neuroscience', '10.1146/annurev.neuro.24.1.167');
const botvinick = src('Botvinick et al., 2001', 'Conflict monitoring and cognitive control', 'Psychological Review', '10.1037/0033-295X.108.3.624');
const altmann = src('Altmann, Trafton & Hambrick, 2014', 'Momentary interruptions can derail the train of thought', 'J. Experimental Psychology: General', '10.1037/a0030986');
const mark = src('Mark, Gudith & Klocke, 2008', 'The cost of interrupted work: more speed and stress', 'Proc. CHI', '10.1145/1357054.1357072');
const rubinstein = src('Rubinstein, Meyer & Evans, 2001', 'Executive control of cognitive processes in task switching', 'J. Exp. Psychology: Human Perception and Performance', '10.1037/0096-1523.27.4.763');

export const GUIDES: Guide[] = [
  {
    id: 'reaction',
    name: 'Reaction time',
    minutes: 'under a minute (quick) or about 2 (extended)',
    scenario: 'sleep',
    question: 'How long does it take to see something and respond?',
    demonstrates: 'Even the simplest response takes time: the light has to be seen, noticed and turned into a movement.',
    task: 'A panel lights up after a random wait. Tap it or press space as fast as you can. Choose 5 or 20 valid trials.',
    measures: 'The time from the light appearing to your press, including delay from your screen and input device.',
    regions: [
      { name: 'Primary visual cortex', ids: both('pericalcarine'), role: 'The first cortical area to receive what you see, here the change in the panel.', source: visual },
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with directing attention, here staying ready for the change.', source: corbetta, relations: ['looking'] },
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
    minutes: 'about 1 minute',
    scenario: 'focus',
    question: 'Can you ignore something you cannot help reading?',
    demonstrates: 'The Stroop effect: a practised habit, reading, competes with the goal of naming the ink colour.',
    task: 'Colour words appear in coloured ink. Choose the ink colour and ignore the word. 20 rounds, half of them conflicting.',
    measures: 'Your response time when word and ink match, when they conflict, and your accuracy.',
    regions: [
      { name: 'Dorsolateral prefrontal cortex', ids: both('rostralmiddlefrontal'), role: 'Associated with holding the rule “name the ink” in place. Shown here by an approximate atlas region.', source: macdonald },
      { name: 'Anterior cingulate', ids: both('caudalanteriorcingulate'), role: 'Associated with registering that two responses are competing.', source: macdonald, relations: ['control'] },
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
    name: 'Spatial recall',
    minutes: '1 to 2 minutes',
    scenario: 'focus',
    question: 'How many places can you hold in mind, in order?',
    demonstrates: 'Short-term spatial memory is limited. The task is a screen version of the Corsi block-tapping test.',
    task: 'Squares light up one at a time. Repeat the order. The sequence grows until you miss.',
    measures: 'The longest sequence you repeated correctly in this attempt.',
    regions: [
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with keeping attention on locations in space, here the squares to revisit.', source: corbetta },
      { name: 'Caudal middle frontal cortex', ids: both('caudalmiddlefrontal'), role: 'Activity in this part of the prefrontal cortex is linked to maintaining information after it has disappeared.', source: curtis, relations: ['rules'] },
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
    minutes: '40 seconds (demonstration), 2 to 4 minutes (short or full)',
    scenario: 'switching',
    question: 'What does it cost to change what you are doing?',
    demonstrates: 'The switch cost: responses are usually slower just after the rule changes.',
    task: 'Each screen shows one digit. Practise, classify it by one rule at a time (odd or even; less or greater than five), then with both rules mixed. The quick demonstration shows only a few mixed trials.',
    measures: 'Median correct response time on switch and repeat trials inside the mixed block, accuracy for each, and separately how single-rule blocks compare.',
    regions: [
      { name: 'Inferior frontal junction (approximate)', ids: both('parsopercularis'), role: 'Associated with updating which rule applies. The atlas has no exact label for it, so the neighbouring pars opercularis is shown.', source: kim },
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with re-directing attention to the information the new rule needs.', source: kim, relations: ['rules'] },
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
  {
    id: 'focus',
    name: 'Focus',
    minutes: 'about 2 minutes',
    scenario: 'focus',
    question: 'What changes when you are interrupted?',
    demonstrates: 'A short symbol search, done once undisturbed and once with brief interruptions. The two blocks use the same kind of items, in random order.',
    task: 'Say whether a symbol appears in a row. One block has a quick sum in it every few trials. About two minutes.',
    measures: 'Time on the search trials, correct answers and errors in each block, and the first trial after each interruption against the others.',
    regions: [
      { name: 'Superior parietal cortex', ids: both('superiorparietal'), role: 'Associated with directing attention across locations, here along the row.', source: corbetta },
      { name: 'Dorsolateral prefrontal cortex', ids: both('rostralmiddlefrontal'), role: 'Associated with holding the current goal, which has to be picked up again after an interruption.', source: miller, relations: ['rules'] },
      { name: 'Anterior cingulate', ids: both('caudalanteriorcingulate'), role: 'Associated with noticing competing demands.', source: botvinick, relations: ['control'] },
    ],
    research: [
      { finding: 'Interruptions of a few seconds doubled or tripled errors in keeping one’s place in a sequence of steps.', source: altmann },
      { finding: 'In another study, interrupted work was finished faster with no loss of quality, but with more stress and effort. An effect of interruption is not guaranteed to show as slower or worse work.', source: mark },
    ],
    apply: [
      'Protect time for work where losing your place is costly.',
      'Before answering an interruption, note your next step.',
      'Judge interruptions by how they feel as well as how fast you finish.',
    ],
    limit: 'This does not measure your capacity to focus or your productivity. A few dozen trials are noisy, and the effect may not appear.',
  },
];
