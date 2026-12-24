/** Trial generation and scoring for the four experiments. No React, so it can be tested. */

export const COLOURS = [
  // Dark enough to read on the light panel. Purple stands where yellow would be unreadable.
  { name: 'Red', hex: '#c42121' },
  { name: 'Blue', hex: '#1857c4' },
  { name: 'Green', hex: '#1c7a36' },
  { name: 'Purple', hex: '#7a2ea8' },
] as const;

export interface StroopTrial {
  word: number;
  ink: number;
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

function shuffle<T>(items: T[], random: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = pick(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
