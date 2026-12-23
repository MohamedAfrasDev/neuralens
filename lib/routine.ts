/** One hypothetical day split into activities that cannot overlap, in minutes. */
export const DAY = 24 * 60;

export interface Segment {
  id: 'sleep' | 'study' | 'scroll' | 'other' | 'free';
  label: string;
  minutes: number;
}

export function routine(v: { sleep: number; study: number; scroll: number; other: number }): Segment[] {
  let left = DAY;
  const take = (id: Segment['id'], label: string, wanted: number): Segment => {
    const minutes = Math.min(left, Math.max(0, Number.isFinite(wanted) ? wanted : 0));
    left -= minutes;
    return { id, label, minutes };
  };
  const list = [
    take('sleep', 'Sleep', v.sleep),
    take('study', 'Work or study', v.study),
    take('scroll', 'Scrolling', v.scroll),
    take('other', 'Other', v.other),
  ];
  return [...list, { id: 'free', label: 'Unallocated', minutes: left }];
}

/** The most one activity can be given without the day exceeding 24 hours. */
export const room = (others: number[]) => Math.max(0, DAY - others.reduce((a, b) => a + Math.max(0, b), 0));

export const PURPOSES = ['Rest', 'Movement', 'Reading', 'Social time', 'Hobbies', 'Study or work', 'Other'] as const;
export type Purpose = (typeof PURPOSES)[number];
export type Moved = Partial<Record<Purpose, number>>;

/** Gives some of the freed minutes a purpose. No plan can hand out more time than was freed. */
export function reassign(freed: number, moved: Moved, purpose: Purpose, wanted: number): Moved {
  const others = PURPOSES.filter((p) => p !== purpose).reduce((sum, p) => sum + (moved[p] ?? 0), 0);
  const value = Number.isFinite(wanted) ? Math.min(Math.max(0, wanted), Math.max(0, freed - others)) : 0;
  return { ...moved, [purpose]: value };
}

/** The plan cut back to what is still free, and what is left without a purpose. */
export function fit(freed: number, moved: Moved) {
  let left = Math.max(0, freed);
  const given = PURPOSES.map((purpose) => {
    const minutes = Math.min(left, moved[purpose] ?? 0);
    left -= minutes;
    return { purpose, minutes };
  });
  return { given, unallocated: left };
}
