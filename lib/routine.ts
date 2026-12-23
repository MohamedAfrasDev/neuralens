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
