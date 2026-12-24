/** Trial plans and scoring for the timed experiments. No React, so it can be tested. */
import { COLOURS, median, stroopTrials } from './experiments';

export type Task = 'parity' | 'size' | 'colour' | 'search';

export interface Trial {
  task: Task;
  /** parity/size: a digit. colour: the word shown. search: the row of symbols. */
  stimulus: string;
  /** Symbol to look for, in search trials. */
  target?: string;
  /** Index of the correct button. parity: odd, even. size: under 5, over 5. colour: the ink. search: present, absent. */
  answer: number;
  /** Colour-word trials: whether the word names its own ink. */
  matching?: boolean;
  /** Mixed blocks only: did the rule change? null for the first trial and single-rule blocks. */
  switched: boolean | null;
  /** A brief unrelated question is shown before this trial. */
  interrupt?: { a: number; b: number };
}

export interface Block {
  id: 'parity' | 'size' | 'mixed' | 'calm' | 'interrupted' | 'colour';
  title: string;
  instruction: string;
  practice: boolean;
  trials: Trial[];
}

export type Invalid = 'premature' | 'slow' | 'hidden';

export interface Record_ {
  block: Block['id'];
  practice: boolean;
  trial: Trial;
  ms: number;
  correct: boolean;
  invalid: Invalid | null;
}

/** Faster than this cannot be a response to what was shown; slower is treated as a break. */
export const MIN_MS = 150;
export const MAX_MS = 5000;
export const validity = (ms: number): Invalid | null => (ms < MIN_MS ? 'premature' : ms > MAX_MS ? 'slow' : null);

type Random = () => number;

/** A repeatable sequence from a seed, so a run's order can be reproduced. */
export function seeded(seed: number): Random {
  let state = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => ((state = (state * 48271) % 2147483647) - 1) / 2147483646;
}
const pick = <T>(items: ArrayLike<T>, random: Random): T => items[Math.floor(random() * items.length)];

function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Exactly half true and half false (off by one for odd counts), in random order. */
const balanced = (count: number, random: Random) => shuffle(Array.from({ length: count }, (_, i) => i % 2 === 0), random);

/** Digits by [parity answer][size answer]. Five is left out because it is neither under nor over five. */
const DIGITS = [
  [['1', '3'], ['7', '9']],
  [['2', '4'], ['6', '8']],
];

type Rule = 'parity' | 'size';

/** One digit per trial; the rule says which of its two properties counts. */
function ruleTrials(rules: Rule[], mixed: boolean, random: Random): Trial[] {
  // Each rule gets its own balanced list, so neither rule favours one button.
  const count = (rule: Rule) => rules.filter((r) => r === rule).length;
  const answers = { parity: balanced(count('parity'), random), size: balanced(count('size'), random) };
  let previous = '';
  return rules.map((task, i) => {
    const answer = answers[task].pop() ? 0 : 1;
    let stimulus = '';
    // The property that does not count is random, so it agrees with the response only by chance.
    do {
      const other = random() < 0.5 ? 0 : 1;
      const [parity, size] = task === 'parity' ? [answer, other] : [other, answer];
      stimulus = pick(DIGITS[parity][size], random);
    } while (stimulus === previous);
    previous = stimulus;
    return { task, stimulus, answer, switched: mixed && i > 0 ? rules[i - 1] !== task : null };
  });
}

/** A rule order whose transitions are half switches and half repeats. */
export function mixedRules(transitions: number, random: Random = Math.random): Rule[] {
  const rules: Rule[] = [random() < 0.5 ? 'parity' : 'size'];
  for (const change of balanced(transitions, random)) {
    const last = rules[rules.length - 1];
    rules.push(change ? (last === 'parity' ? 'size' : 'parity') : last);
  }
  return rules;
}

const RULE_TEXT = {
  parity: 'Parity rule: is the digit odd (F) or even (J)?',
  size: 'Size rule: is the digit less than five (F) or greater than five (J)?',
  mixed: 'Both rules, mixed. The word above each digit says which one applies.',
};

/**
 * Practice, then single – single(other) – mixed – single(other) – single, so that practice and tiredness
 * weigh about equally on single-rule and mixed trials. Which rule comes first is random.
 */
export function switchPlan(length: 'demo' | 'short' | 'full', random: Random = Math.random): Block[] {
  if (length === 'demo') {
    // Enough to feel both rules and a change between them. Far too few to measure anything reliably.
    const demo = (practice: boolean, transitions: number): Block => ({
      id: 'mixed',
      practice,
      title: practice ? 'Practice: both rules' : 'Demonstration',
      instruction: RULE_TEXT.mixed + ' Odd or less than five is F. Even or greater than five is J.',
      trials: ruleTrials(mixedRules(transitions, random), true, random),
    });
    return [demo(true, 3), demo(false, 12)];
  }
  const [first, second] = random() < 0.5 ? (['parity', 'size'] as const) : (['size', 'parity'] as const);
  const size = length === 'full' ? { practice: 8, single: 16, mixed: 48 } : { practice: 4, single: 8, mixed: 32 };
  const name = { parity: 'Odd or even', size: 'Less or greater than five', mixed: 'Mixed rules' };
  const block = (id: 'parity' | 'size' | 'mixed', count: number, practice = false): Block => ({
    id,
    practice,
    title: `${practice ? 'Practice: ' : ''}${name[id]}`,
    instruction: RULE_TEXT[id],
    trials: ruleTrials(
      id === 'mixed' ? mixedRules(count, random) : Array.from({ length: count }, () => id),
      id === 'mixed',
      random,
    ),
  });
  return [
    block(first, size.practice, true),
    block(second, size.practice, true),
    block('mixed', size.practice, true),
    block(first, size.single),
    block(second, size.single),
    block('mixed', size.mixed),
    block(second, size.single),
    block(first, size.single),
  ];
}

/** The colour-word task: name the ink, not the word. Half match. */
export function stroopPlan(random: Random = Math.random): Block[] {
  const trials = (count: number): Trial[] =>
    stroopTrials(count, random).map((t) => ({ task: 'colour', stimulus: COLOURS[t.word].name, answer: t.ink, matching: t.word === t.ink, switched: null }));
  const block = (practice: boolean, count: number): Block => ({
    id: 'colour',
    practice,
    title: practice ? 'Practice' : 'Colour words',
    instruction: 'Choose the colour of the ink, whatever the word says. Keys 1 to 4, or the buttons.',
    trials: trials(count),
  });
  return [block(true, 4), block(false, 24)];
}

const SYMBOLS = ['◆', '▲', '●', '■', '★', '✚', '◐', '▼', '⬟', '◇', '△', '○'];
const ROW = 7;

function searchTrials(count: number, random: Random): Trial[] {
  return balanced(count, random).map((present) => {
    const [target, ...others] = shuffle([...SYMBOLS], random);
    const row = others.slice(0, ROW);
    if (present) row[Math.floor(random() * ROW)] = target;
    return { task: 'search', stimulus: row.join(' '), target, answer: present ? 0 : 1, switched: null };
  });
}

/** Two matched blocks of symbol search; one is interrupted before every fifth trial. Order is random. */
export function focusPlan(random: Random = Math.random): Block[] {
  const instruction = 'Is the symbol on the left somewhere in the row? F for yes, J for no.';
  const practice: Block = { id: 'calm', practice: true, title: 'Practice', instruction, trials: searchTrials(4, random) };
  const calm: Block = { id: 'calm', practice: false, title: 'Uninterrupted block', instruction, trials: searchTrials(20, random) };
  const interrupted: Block = {
    id: 'interrupted',
    practice: false,
    title: 'Interrupted block',
    instruction: `${instruction} Now and then you will be asked a quick sum first.`,
    trials: searchTrials(20, random).map((t, i) =>
      i > 0 && i % 5 === 0 ? { ...t, interrupt: { a: 11 + Math.floor(random() * 38), b: 11 + Math.floor(random() * 38) } } : t,
    ),
  };
  return [practice, ...(random() < 0.5 ? [calm, interrupted] : [interrupted, calm])];
}

export interface ConditionResult {
  label: string;
  median: number | null;
  /** Share correct among valid trials, or null when there are none. */
  accuracy: number | null;
  valid: number;
  errors: number;
  times: number[];
  /** Spread of the correct response times: the middle half. */
  spread: number | null;
}

/** Width of the middle half of the values, by linear interpolation; null below four values. */
export function iqr(values: readonly number[]): number | null {
  if (values.length < 4) return null;
  const s = [...values].sort((a, b) => a - b);
  const at = (q: number) => {
    const i = (s.length - 1) * q;
    const low = Math.floor(i);
    return s[low] + (s[Math.min(low + 1, s.length - 1)] - s[low]) * (i - low);
  };
  return at(0.75) - at(0.25);
}

/** Median of correct, valid response times; accuracy over valid trials. */
export function condition(label: string, records: readonly Record_[]): ConditionResult {
  const valid = records.filter((r) => !r.invalid);
  const right = valid.filter((r) => r.correct);
  return {
    label,
    median: median(right.map((r) => r.ms)),
    accuracy: valid.length ? right.length / valid.length : null,
    valid: valid.length,
    errors: valid.length - right.length,
    times: right.map((r) => r.ms),
    spread: iqr(right.map((r) => r.ms)),
  };
}

const gap = (a: ConditionResult, b: ConditionResult) => (a.median === null || b.median === null ? null : a.median - b.median);

/** Switch and repeat are compared within the mixed block; single-rule blocks are a separate comparison. */
export function analyseSwitching(records: readonly Record_[]) {
  const main = records.filter((r) => !r.practice);
  const mixed = main.filter((r) => r.block === 'mixed' && r.trial.switched !== null);
  const repeat = condition('Repeat (mixed block)', mixed.filter((r) => !r.trial.switched));
  const switched = condition('Switch (mixed block)', mixed.filter((r) => r.trial.switched));
  const single = condition('Single-rule blocks', main.filter((r) => r.block !== 'mixed'));
  return { repeat, switched, single, switchCost: gap(switched, repeat), mixingCost: gap(repeat, single) };
}

export function analyseStroop(records: readonly Record_[]) {
  const main = records.filter((r) => !r.practice);
  const matching = condition('Matching word', main.filter((r) => r.trial.matching));
  const conflicting = condition('Conflicting word', main.filter((r) => !r.trial.matching));
  return { matching, conflicting, interference: gap(conflicting, matching) };
}

export function analyseFocus(records: readonly Record_[]) {
  const main = records.filter((r) => !r.practice);
  const of = (id: Block['id']) => main.filter((r) => r.block === id);
  const calm = condition('Uninterrupted', of('calm'));
  const interrupted = condition('Interrupted', of('interrupted'));
  const after = condition('First after an interruption', of('interrupted').filter((r) => r.trial.interrupt));
  const other = condition('Other trials in that block', of('interrupted').filter((r) => !r.trial.interrupt));
  /** Time spent answering the task itself; the sums are not counted. */
  const total = (id: Block['id']) => of(id).filter((r) => !r.invalid).reduce((sum, r) => sum + r.ms, 0);
  return { calm, interrupted, after, other, calmTotal: total('calm'), interruptedTotal: total('interrupted'), resumeCost: gap(after, other) };
}

export interface Verdict {
  /** Null when there are too few correct trials to show a difference at all. */
  difference: number | null;
  /** Reasons to read the number with caution, in plain words. */
  cautions: string[];
  summary: string;
}

/** Differences smaller than this are reported as "about the same". A rule of thumb, not a statistical test. */
export const SMALL_MS = 25;
const LOW_ACCURACY = 0.8;

/** What the local switching cost can honestly be said to show. */
export function judgeSwitching(records: readonly Record_[], demo: boolean): Verdict {
  const { repeat, switched, switchCost } = analyseSwitching(records);
  const main = records.filter((r) => !r.practice);
  const needed = demo ? 3 : 8;
  const enough = repeat.times.length >= needed && switched.times.length >= needed;
  const difference = enough && switchCost !== null ? Math.round(switchCost) : null;
  const cautions: string[] = [];
  if (demo) cautions.push('A demonstration has far too few trials for a reliable switching-cost estimate.');
  if ([repeat, switched].some((c) => c.accuracy !== null && c.accuracy < LOW_ACCURACY))
    cautions.push(`Accuracy was below ${LOW_ACCURACY * 100}% in at least one condition, so the times are hard to interpret.`);
  if (main.length && main.filter((r) => r.invalid).length / main.length > 0.2) cautions.push('More than a fifth of the trials were left out.');
  const summary =
    difference === null
      ? `Not enough correct trials to compare: at least ${needed} are needed for both switch and repeat.`
      : Math.abs(difference) < SMALL_MS
        ? `Switch and repeat trials took about the same time here (${Math.abs(difference)} ms apart).`
        : difference > 0
          ? `Inside the mixed block, switch trials were ${difference} ms slower than repeat trials.`
          : `Switch trials were ${-difference} ms faster than repeat trials this time. That is the actual result; runs vary.`;
  return { difference, cautions, summary };
}

/** Below this many correct answers in either condition, no difference is stated. */
export const MIN_CORRECT = { stroop: 6, afterInterruption: 2 };

/** A difference between two conditions, only when both have enough correct answers to have a middle. */
const stated = (a: ConditionResult, b: ConditionResult, needed: number) =>
  a.times.length >= needed && b.times.length >= needed && a.median !== null && b.median !== null ? Math.round(a.median - b.median) : null;

const lowAccuracy = (...c: ConditionResult[]) =>
  c.some((x) => x.accuracy !== null && x.accuracy < LOW_ACCURACY) ? [`Accuracy was below ${LOW_ACCURACY * 100}% in at least one condition, so the times are hard to interpret.`] : [];

export function judgeStroop(records: readonly Record_[]): Verdict {
  const { matching, conflicting } = analyseStroop(records);
  const difference = stated(conflicting, matching, MIN_CORRECT.stroop);
  const summary =
    difference === null
      ? 'There were not enough correct answers to compare the two kinds of word.'
      : Math.abs(difference) < SMALL_MS
        ? `Both kinds of word took about the same time here (${Math.abs(difference)} ms apart). That is your actual result.`
        : difference > 0
          ? `You were ${difference} ms slower when the word named a different colour.`
          : `You were ${-difference} ms faster on conflicting words this time. That is the actual result; runs vary.`;
  return { difference, summary, cautions: ['About a dozen words of each kind is a short run, so the difference can change a lot from one try to the next.', ...lowAccuracy(matching, conflicting)] };
}

export function judgeFocus(records: readonly Record_[]): Verdict {
  const { calm, interrupted, after, other } = analyseFocus(records);
  const difference = stated(after, other, MIN_CORRECT.afterInterruption);
  const summary =
    difference === null
      ? 'There were not enough correct trials to look at the moment after an interruption.'
      : Math.abs(difference) < SMALL_MS
        ? `The first trial after an interruption took about as long as the others in that block (${Math.abs(difference)} ms apart).`
        : difference > 0
          ? `The first trial after an interruption took ${difference} ms longer than the others in that block.`
          : `The first trial after an interruption was ${-difference} ms faster than the others this time.`;
  return { difference, summary, cautions: ['Only three trials come straight after an interruption. Treat this difference as an illustration, not a measurement of you.', ...lowAccuracy(calm, interrupted)] };
}
