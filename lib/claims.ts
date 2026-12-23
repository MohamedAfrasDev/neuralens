/**
 * The evidence registry. Each claim the Scenario Lab makes points at one publication here.
 * Wording was checked against the paper's abstract (or the stated part of its full text).
 * Where only the title could be checked, the claim is limited to what the title states.
 * None of this has been reviewed by a domain expert.
 */
import { LIFE_CLAIMS, LIFE_STUDIES } from './lifestyle/evidence';

export type EvidenceType = 'anatomy' | 'physiology' | 'mechanism' | 'association' | 'experiment' | 'guidance' | 'concept';

export const EVIDENCE_LABEL: Record<EvidenceType, string> = {
  anatomy: 'Anatomical knowledge',
  physiology: 'Physiological knowledge',
  mechanism: 'Established cognitive mechanism',
  association: 'Observational association',
  experiment: 'Experimental finding',
  guidance: 'Public health guidance',
  concept: 'Conceptual illustration',
};

export interface Study {
  authors: string;
  year: number;
  title: string;
  journal: string;
  /** Papers have a DOI; guidance pages have an address. */
  doi?: string;
  url?: string;
  design: string;
  population: string;
  findings: string;
  limitations: string;
  /** When the outcome was measured; null when the paper is not about an interval. */
  interval: string | null;
  /** For studies shown at a timeline endpoint. */
  intervention?: string;
  outcomes?: string;
}

export interface Claim {
  id: string;
  scenarios: string[];
  type: EvidenceType;
  text: string;
  study: StudyId;
  /** The same claim in scientific terms, for Science mode. */
  science?: string;
  review?: Review;
}

/** What was read to check a claim, and when. No claim here has had expert review. */
export interface Review {
  basis: 'abstract' | 'page' | 'title';
  checked: string;
  status: 'source-checked';
}

const study = (s: Study) => s;

const SCENARIO_STUDIES = {
  castelo: study({
    authors: 'Castelo, Kushlev, Ward, Esterman & Reiner', year: 2025,
    title: 'Blocking mobile internet on smartphones improves sustained attention, mental health, and subjective well-being',
    journal: 'PNAS Nexus', doi: '10.1093/pnasnexus/pgaf017',
    design: 'Month-long randomised controlled trial with a delayed-intervention group; mobile internet blocked for two weeks.',
    population: 'Volunteers with iPhones, mostly motivated to reduce phone use. 467 committed; 119 met the compliance definition; 313 completed all surveys.',
    findings: 'Objectively measured sustained attention, mental health and well-being improved. Mean daily screen time in the first intervention group went from 314 to 161 minutes.',
    limitations: 'Blocked all mobile internet, not doomscrolling in particular. Low compliance. Self-reports may be shaped by expectations.',
    interval: '2 weeks',
    intervention: 'An app blocked all mobile internet on the participant’s iPhone; calls and texts still worked, as did internet on other devices.',
    outcomes: 'Mental health and well-being questionnaires, and sustained attention measured with a continuous performance task.',
  }),
  sharma: study({
    authors: 'Sharma, Lee & Johnson', year: 2022,
    title: 'The dark at the end of the tunnel: doomscrolling on social media newsfeeds',
    journal: 'Technology, Mind, and Behavior', doi: '10.1037/tmb0000059',
    design: 'Development and validation of a self-report scale using survey panels.',
    population: 'Survey panelists across OECD countries (401 and 502 people).',
    findings: 'Doomscrolling is persistent attention to negative information in newsfeeds. It was linked to problematic internet and social media use, fear of missing out, anxiety and lower self-control.',
    limitations: 'Cross-sectional self-report. It cannot show what causes what, and it involved no brain imaging.',
    interval: null,
  }),
  stothart: study({
    authors: 'Stothart, Mitchum & Yehnert', year: 2015,
    title: 'The attentional cost of receiving a cell phone notification',
    journal: 'J. Exp. Psychology: Human Perception and Performance', doi: '10.1037/xhp0000100',
    design: 'Laboratory experiment with an attention-demanding task.',
    population: 'Study participants performing the task while their phone did or did not receive notifications.',
    findings: 'Notifications alone disrupted performance, even without touching the phone.',
    limitations: 'A short laboratory task; it does not measure the effect on a working day.',
    interval: null,
  }),
  altmann: study({
    authors: 'Altmann, Trafton & Hambrick', year: 2014,
    title: 'Momentary interruptions can derail the train of thought',
    journal: 'J. Experimental Psychology: General', doi: '10.1037/a0030986',
    design: 'Laboratory experiment on a task with a fixed sequence of steps.',
    population: 'Study participants performing a sequence task.',
    findings: 'Interruptions averaging 2.8 s doubled, and 4.4 s tripled, the rate of sequence errors on the following trial. Other errors were unaffected.',
    limitations: 'Error rates from one laboratory task do not transfer directly to everyday work.',
    interval: null,
  }),
  mark: study({
    authors: 'Mark, Gudith & Klocke', year: 2008,
    title: 'The cost of interrupted work: more speed and stress',
    journal: 'Proc. CHI Conference on Human Factors in Computing Systems', doi: '10.1145/1357054.1357072',
    design: 'Controlled study of interrupted office-style work.',
    population: 'Study participants doing simulated office tasks.',
    findings: 'Interrupted work was finished faster with no difference in quality, but with more stress, frustration, time pressure and effort.',
    limitations: 'Short simulated tasks. Faster completion means interruption costs are not always lost time.',
    interval: null,
  }),
  monsell: study({
    authors: 'Monsell', year: 2003, title: 'Task switching',
    journal: 'Trends in Cognitive Sciences', doi: '10.1016/S1364-6613(03)00028-7',
    design: 'Review of task-switching experiments.',
    population: 'Laboratory studies of people switching among simple tasks.',
    findings: 'Responses are slower and usually less accurate just after a switch. Preparation reduces the cost but does not remove it. Imaging cannot yet separate controlling from controlled regions.',
    limitations: 'Simple tasks with rapid switches.',
    interval: null,
  }),
  rogers: study({
    authors: 'Rogers & Monsell', year: 1995,
    title: 'Costs of a predictible switch between simple cognitive tasks',
    journal: 'J. Experimental Psychology: General', doi: '10.1037/0096-3445.124.2.207',
    design: 'Series of laboratory experiments alternating digit and letter classification.',
    population: 'Study participants.',
    findings: 'Even with 1.2 s to prepare for a predictable switch, a large response-time cost remained on the first trial of the new task.',
    limitations: 'Predictable switches between two very simple rules.',
    interval: null,
  }),
  vandongen: study({
    authors: 'Van Dongen, Maislin, Mullington & Dinges', year: 2003,
    title: 'The cumulative cost of additional wakefulness',
    journal: 'Sleep', doi: '10.1093/sleep/26.2.117',
    design: 'Randomised laboratory study: 4, 6 or 8 hours in bed for 14 nights, or 3 nights without sleep.',
    population: '48 healthy adults aged 21 to 38.',
    findings: 'At 4 and 6 hours in bed, cognitive deficits accumulated over the 14 days. Sleepiness ratings rose much less and did not separate the two groups.',
    limitations: 'Young healthy adults under controlled conditions. Group results, not an individual forecast.',
    interval: '14 days',
    intervention: 'Time in bed held at 4, 6 or 8 hours for 14 consecutive nights.',
    outcomes: 'Repeated tests of vigilance and cognition, and sleepiness ratings.',
  }),
  belenky: study({
    authors: 'Belenky et al.', year: 2003,
    title: 'Patterns of performance degradation and restoration during sleep restriction and subsequent recovery',
    journal: 'Journal of Sleep Research', doi: '10.1046/j.1365-2869.2003.00337.x',
    design: 'Laboratory dose-response study: 3, 5, 7 or 9 hours in bed for 7 days, then 3 recovery days at 8 hours.',
    population: '66 healthy volunteers.',
    findings: 'Response speed fell and lapses rose with severe restriction; 9 hours stayed at baseline. After 5 or 7 hours, speed had not returned to baseline after 3 recovery nights.',
    limitations: 'Laboratory vigilance task; time in bed is not the same as time asleep.',
    interval: '7 days',
    intervention: 'Time in bed held at 3, 5, 7 or 9 hours for 7 nights.',
    outcomes: 'Psychomotor vigilance task response speed and lapses.',
  }),
  watson: study({
    authors: 'Watson et al. (AASM and SRS panel)', year: 2015,
    title: 'Recommended amount of sleep for a healthy adult: a joint consensus statement',
    journal: 'Sleep', doi: '10.5665/sleep.4716',
    design: 'Expert consensus using a modified RAND appropriateness method.',
    population: 'Recommendation for healthy adults.',
    findings: 'Adults should sleep 7 or more hours per night on a regular basis to promote optimal health.',
    limitations: 'A population recommendation; individual need varies.',
    interval: null,
  }),
  lim: study({
    authors: 'Lim & Dinges', year: 2010,
    title: 'A meta-analysis of the impact of short-term sleep deprivation on cognitive variables',
    journal: 'Psychological Bulletin', doi: '10.1037/a0018883',
    design: 'Meta-analysis of 70 articles on under 48 hours without sleep.',
    population: 'Participants in total sleep deprivation studies.',
    findings: 'The largest effect was on lapses in simple attention (g = -0.78); reasoning accuracy was barely affected.',
    limitations: 'Total sleep loss, which differs from shortened nights.',
    interval: 'Under 48 hours awake',
  }),
  yoo: study({
    authors: 'Yoo, Gujar, Hu, Jolesz & Walker', year: 2007,
    title: 'The human emotional brain without sleep: a prefrontal amygdala disconnect',
    journal: 'Current Biology', doi: '10.1016/j.cub.2007.08.007',
    design: 'Functional MRI comparison of sleep-deprived and rested people.',
    population: 'Healthy study participants.',
    findings: 'After sleep deprivation, amygdala responses to negative images and coupling with prefrontal cortex differed, as the title describes.',
    limitations: 'One imaging study of acute sleep loss. Only the title-level finding is used here.',
    interval: null,
  }),
  krause: study({
    authors: 'Krause et al.', year: 2017, title: 'The sleep-deprived human brain',
    journal: 'Nature Reviews Neuroscience', doi: '10.1038/nrn.2017.55',
    design: 'Narrative review.', population: 'Human sleep-loss studies.',
    findings: 'Reviews effects of sleep loss on attention, memory, reward and emotion.',
    limitations: 'A review, not a single measured effect.', interval: null,
  }),
  haber: study({
    authors: 'Haber & Knutson', year: 2009,
    title: 'The reward circuit: linking primate anatomy and human imaging',
    journal: 'Neuropsychopharmacology', doi: '10.1038/npp.2009.129',
    design: 'Review of primate anatomy and human imaging.', population: 'Primate and human studies.',
    findings: 'Anterior cingulate, orbital prefrontal cortex, ventral striatum, ventral pallidum and midbrain dopamine neurons are central to reward processing.',
    limitations: 'About reward in general, not phones or news feeds.', interval: null,
  }),
  menon: study({
    authors: 'Menon & Uddin', year: 2010,
    title: 'Saliency, switching, attention and control: a network model of insula function',
    journal: 'Brain Structure and Function', doi: '10.1007/s00429-010-0262-0',
    design: 'Review proposing a network model.', population: 'Human imaging studies.',
    findings: 'Proposes that the anterior insula and anterior cingulate form a salience network that marks important events and engages control.',
    limitations: 'A model, not a demonstrated sequence of events.', interval: null,
  }),
  corbetta: study({
    authors: 'Corbetta & Shulman', year: 2002,
    title: 'Control of goal-directed and stimulus-driven attention in the brain',
    journal: 'Nature Reviews Neuroscience', doi: '10.1038/nrn755',
    design: 'Review.', population: 'Human and animal studies.',
    findings: 'Describes partly separate fronto-parietal systems for chosen and captured attention.',
    limitations: 'Network-level account.', interval: null,
  }),
  miller: study({
    authors: 'Miller & Cohen', year: 2001, title: 'An integrative theory of prefrontal cortex function',
    journal: 'Annual Review of Neuroscience', doi: '10.1146/annurev.neuro.24.1.167',
    design: 'Theoretical review.', population: 'Human and animal studies.',
    findings: 'Proposes that the prefrontal cortex maintains goals that bias processing elsewhere.',
    limitations: 'A theory of function.', interval: null,
  }),
  botvinick: study({
    authors: 'Botvinick et al.', year: 2001, title: 'Conflict monitoring and cognitive control',
    journal: 'Psychological Review', doi: '10.1037/0033-295X.108.3.624',
    design: 'Theory with computational modelling.', population: 'Re-analysis of experimental findings.',
    findings: 'Links the anterior cingulate to detecting response conflict.',
    limitations: 'One account of anterior cingulate function.', interval: null,
  }),
  wood: study({
    authors: 'Wood & Rünger', year: 2016, title: 'Psychology of habit',
    journal: 'Annual Review of Psychology', doi: '10.1146/annurev-psych-122414-033417',
    design: 'Review.', population: 'Human and animal studies.',
    findings: 'Habits are cued by context and depend less on current goals.',
    limitations: 'General habit research, not specific to phones.', interval: null,
  }),
} satisfies Record<string, Study>;

export const STUDIES = { ...SCENARIO_STUDIES, ...LIFE_STUDIES };
export type StudyId = keyof typeof STUDIES;

const claim = (id: string, scenarios: string[], type: EvidenceType, study: StudyId, text: string): Claim => ({ id, scenarios, type, study, text });

export const CLAIMS: Claim[] = [
  claim('doom-definition', ['doomscrolling'], 'association', 'sharma', 'Doomscrolling is persistent attention to negative news in feeds, which differs from social media use in general.'),
  claim('doom-correlates', ['doomscrolling'], 'association', 'sharma', 'People who report more doomscrolling also report more anxiety, fear of missing out and lower self-control. The direction of cause is unknown.'),
  claim('reward-circuit', ['doomscrolling'], 'anatomy', 'haber', 'The ventral striatum, orbital prefrontal and anterior cingulate cortex are central parts of the reward circuit.'),
  claim('salience', ['doomscrolling', 'focus'], 'concept', 'menon', 'The anterior insula and anterior cingulate are proposed to flag salient events and engage control.'),
  claim('habit', ['doomscrolling'], 'mechanism', 'wood', 'A repeated action can come to be cued by its context and depend less on current goals.'),
  claim('mobile-rct', ['doomscrolling'], 'experiment', 'castelo', 'Blocking all mobile internet for two weeks improved sustained attention and well-being in a randomised trial. It did not target doomscrolling.'),
  claim('notification', ['doomscrolling', 'focus', 'switching'], 'experiment', 'stothart', 'A notification can disrupt an attention-demanding task even when the phone is not touched.'),
  claim('switch-cost', ['switching'], 'mechanism', 'monsell', 'Responses are slower and usually less accurate immediately after switching tasks.'),
  claim('switch-preparation', ['switching'], 'experiment', 'rogers', 'Being able to prepare reduces the switch cost but does not remove it.'),
  claim('attention-systems', ['switching', 'focus'], 'anatomy', 'corbetta', 'Frontal and parietal areas take part in directing attention towards chosen or captured targets.'),
  claim('goal', ['switching', 'focus'], 'concept', 'miller', 'The prefrontal cortex is thought to hold goals that shape what gets priority.'),
  claim('conflict', ['switching', 'focus', 'doomscrolling'], 'concept', 'botvinick', 'The anterior cingulate is linked to noticing competition between responses.'),
  claim('sequence-errors', ['focus'], 'experiment', 'altmann', 'Interruptions of a few seconds doubled or tripled errors in keeping one’s place in a sequence of steps.'),
  claim('interrupt-stress', ['focus', 'switching'], 'experiment', 'mark', 'Interrupted work was finished faster with similar quality, at the price of more stress and effort.'),
  claim('restriction-accumulates', ['sleep'], 'experiment', 'vandongen', 'With 4 or 6 hours in bed for 14 nights, performance deficits accumulated while felt sleepiness rose much less.'),
  claim('restriction-dose', ['sleep'], 'experiment', 'belenky', 'Over 7 days, shorter time in bed led to slower responses and more lapses; 9 hours stayed at baseline.'),
  claim('lapses', ['sleep'], 'experiment', 'lim', 'Short-term total sleep deprivation affects lapses of simple attention most.'),
  claim('sleep-emotion', ['sleep'], 'experiment', 'yoo', 'One imaging study found an altered amygdala and prefrontal response to negative images after sleep deprivation.'),
  claim('sleep-review', ['sleep'], 'mechanism', 'krause', 'Sleep loss affects attention, memory, reward and emotion.'),
  claim('seven-hours', ['sleep'], 'association', 'watson', 'Experts recommend that adults regularly sleep 7 hours or more.'),
];

const ALL = new Map<string, Claim>([...CLAIMS, ...LIFE_CLAIMS].map((c) => [c.id, c]));

export const claimById = (id: string): Claim => {
  const found = ALL.get(id);
  if (!found) throw new Error(`Unknown claim: ${id}`);
  return found;
};
