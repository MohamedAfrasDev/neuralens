/** Trial generation and scoring for the four experiments. No React, so it can be tested. */

export const COLOURS = [
  { name: 'Red', hex: '#ff7b72' },
  { name: 'Blue', hex: '#6ea8ff' },
  { name: 'Green', hex: '#6fd08c' },
  { name: 'Yellow', hex: '#f2cc60' },
] as const;

export interface StroopTrial {
  word: number;
  ink: number;
}

export interface SwitchTrial {
  rule: 'number' | 'letter';
  digit: number;
  letter: string;
  /** 0 = left button (odd or vowel), 1 = right (even or consonant). */
  answer: 0 | 1;
  switched: boolean;
}

export interface Result {
  ms: number;
  correct: boolean;
  /** The condition this trial belongs to: true for incongruent or switch trials. */
  hard: boolean;
}

const pick = (n: number, random: () => number) => Math.floor(random() * n);

/** Half congruent, half incongruent, in random order. */
export function stroopTrials(count: number, random = Math.random): StroopTrial[] {
  const congruent = shuffle(Array.from({ length: count }, (_, i) => i % 2 === 0), random);
  return congruent.map((same) => {
    const word = pick(COLOURS.length, random);
    return { word, ink: same ? word : (word + 1 + pick(COLOURS.length - 1, random)) % COLOURS.length };
  });
}

export function switchTrials(count: number, random = Math.random): SwitchTrial[] {
  const rules = Array.from({ length: count }, () => (random() < 0.5 ? 'number' : 'letter') as SwitchTrial['rule']);
  return rules.map((rule, i) => {
    const digit = 2 + pick(8, random);
    const letter = 'AEIUGKMR'[pick(8, random)];
    const answer = rule === 'number' ? (digit % 2 === 1 ? 0 : 1) : 'AEIU'.includes(letter) ? 0 : 1;
    return { rule, digit, letter, answer, switched: i > 0 && rules[i - 1] !== rule };
  });
}

export function sequence(length: number, cells: number, random = Math.random): number[] {
  const out: number[] = [];
  while (out.length < length) {
    const next = pick(cells, random);
    if (next !== out[out.length - 1]) out.push(next);
  }
  return out;
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Median correct response time per condition, their difference, and overall accuracy. */
export function summarise(results: Result[]) {
  const time = (hard: boolean) => median(results.filter((r) => r.correct && r.hard === hard).map((r) => r.ms));
  const easy = time(false);
  const hard = time(true);
  return {
    easy,
    hard,
    cost: easy === null || hard === null ? null : hard - easy,
    accuracy: results.length ? results.filter((r) => r.correct).length / results.length : 0,
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = pick(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
