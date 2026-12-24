/**
 * Two routines compared over days. Every number is arithmetic on what the person entered; nothing
 * here estimates anything about the brain. (The single-session comparison walks the scenario graph.)
 */
import { room } from './routine';

export type PatternId = 'a' | 'b';
export type TimelineView = 'session' | 'days';

export interface Param {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  a: number;
  b: number;
  /** The everyday question the control answers. */
  ask?: string;
  /** One value for both patterns. */
  shared?: boolean;
}

export type Values = Record<string, number>;

export interface Metric {
  label: string;
  value: string;
}

export interface Comparison {
  labels: Record<PatternId, string>;
  params: Param[];
  /** Further differences worth saying out loud. */
  also?: (a: Values, b: Values, day: number) => string[];
  /** Totals after `day` whole days. */
  metrics: (v: Values, day: number) => Metric[];
  difference: (a: Values, b: Values, day: number) => string;
  assumptions: string[];
  /** Structures shown on the one shared reference brain. It never changes with the day. */
  reference: string[];
  /** A 24-hour day made from these inputs, in minutes, for scenarios where time use is the point. */
  day?: { keys: string[]; minutes: (v: Values) => { sleep: number; study: number; scroll: number; other: number } };
  /** Study findings, each shown only at the day it was measured. Never interpolated. */
  endpoints: { day: number; claim: string; applies?: (a: Values, b: Values) => boolean }[];
  /** The one total charted day by day. */
  series: { label: string; unit: string; value: (v: Values, day: number) => number };
}

export const MAX_DAYS = 30;
export const DAY_MARKS = [1, 7, 14, 21, 30];

export function duration(minutes: number): string {
  const total = Math.round(Math.abs(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export const blockMinutes = (sessionMinutes: number, switches: number) => sessionMinutes / (switches + 1);

const p = (key: string, label: string, unit: string, min: number, max: number, step: number, a: number, b: number, shared = false): Param =>
  ({ key, label, unit, min, max, step, a, b, shared });

/** Work routines share their arithmetic; task switching and deep focus differ only in wording. */
function workRoutine(noun: string, labels: Record<PatternId, string>, a: number, b: number): Comparison {
  const plural = noun.endsWith('ch') ? `${noun}es` : `${noun}s`;
  return {
    labels,
    params: [
      p('session', 'Work session', 'min', 30, 240, 15, 120, 120, true),
      p('switches', `Planned ${plural} per session`, '', 0, 40, 1, a, b),
      p('overhead', 'Assumed restart time per switch', 's', 0, 300, 10, 60, 60, true),
      p('measured', 'Your lab switch cost (0 if unmeasured)', 'ms', 0, 2000, 10, 0, 0, true),
    ],
    metrics: (v, day) => {
      const count = v.switches * day;
      const list: Metric[] = [
        { label: `Planned ${plural} so far`, value: String(count) },
        { label: 'Uninterrupted block', value: duration(blockMinutes(v.session, v.switches)) },
        { label: 'Assumed restart overhead', value: duration((count * v.overhead) / 60) },
      ];
      if (v.measured > 0) list.push({ label: 'At your lab-task cost', value: `${((count * v.measured) / 1000).toFixed(1)} s` });
      return list;
    },
    difference: (x, y, day) => {
      const gap = Math.abs((x.switches - y.switches) * day);
      return `${gap} ${gap === 1 ? noun : plural} apart`;
    },
    assumptions: [
      'One session per working day.',
      `The uninterrupted block assumes planned ${plural} are spread evenly.`,
      'Restart overhead is your number times the count. It is an assumption, not a research estimate.',
      'A switch cost from a laboratory-style task cannot be generalised to workplace interruptions.',
    ],
    reference: ['prefrontal', 'parietal', 'acc'],
    endpoints: [],
    series: { label: `Planned ${plural}, added up`, unit: plural, value: (v, day) => v.switches * day },
  };
}

export const COMPARISONS: Record<string, Comparison> = {
  doomscrolling: {
    labels: { a: 'Existing habit', b: 'Intentional use' },
    params: [
      { ...p('scroll', 'Scrolling per day', 'min', 0, 960, 15, 180, 30), ask: 'How long do you scroll each day?' },
      { ...p('checks', 'Planned notification checks', '', 0, 200, 5, 60, 10), ask: 'How many times do you check your phone?' },
      { ...p('focus', 'Scheduled study or work', 'min', 0, 960, 15, 240, 240), ask: 'How long do you plan to study or work?' },
      { ...p('sleep', 'Sleep', 'min', 0, 960, 15, 420, 420), ask: 'How long do you sleep?' },
      { ...p('other', 'Other activities', 'min', 0, 960, 15, 300, 300), ask: 'How long do other things take?' },
    ],
    metrics: (v, day) => [
      { label: 'Scrolling time', value: duration(v.scroll * day) },
      { label: 'Notification checks', value: String(v.checks * day) },
      { label: 'Scheduled work', value: duration(v.focus * day) },
    ],
    difference: (a, b, day) => (a.scroll === b.scroll ? 'The same scrolling in A and B' : `${duration((a.scroll - b.scroll) * day)} less scrolling in ${a.scroll > b.scroll ? 'B' : 'A'}`),
    assumptions: [
      'Totals are your daily figures multiplied by days.',
      'Time not spent scrolling is left unallocated unless you allocate it. It does not guarantee productivity or better health.',
      'The brain is the same on every day: no study supports drawing a day-by-day biological change.',
    ],
    reference: ['ventral-striatum', 'insula', 'prefrontal', 'acc'],
    also: (a, b, day) => {
      const checks = (a.checks - b.checks) * day;
      return [`${Math.abs(checks)} ${checks >= 0 ? 'fewer' : 'more'} phone checks in B`];
    },
    day: { keys: ['sleep', 'focus', 'scroll', 'other'], minutes: (v) => ({ sleep: v.sleep, study: v.focus, scroll: v.scroll, other: v.other }) },
    endpoints: [{ day: 14, claim: 'mobile-rct' }],
    series: { label: 'Scrolling time, added up', unit: 'h', value: (v, day) => (v.scroll * day) / 60 },
  },
  switching: workRoutine('switch', { a: 'Interrupted work', b: 'Protected blocks' }, 15, 3),
  focus: workRoutine('interruption', { a: 'With interruptions', b: 'Uninterrupted' }, 8, 0),
  sleep: {
    labels: { a: 'Shorter nights', b: 'Longer nights' },
    params: [
      p('hours', 'Time in bed per night', 'h', 4, 9, 0.5, 6, 8),
      p('study', 'Work or study', 'min', 0, 960, 15, 480, 480),
      p('scroll', 'Scrolling', 'min', 0, 960, 15, 180, 60),
      p('other', 'Other activities', 'min', 0, 960, 15, 240, 240),
    ],
    metrics: (v, day) => [
      { label: 'Total time in bed', value: duration(v.hours * 60 * day) },
      { label: 'Nights under 7 h', value: String(v.hours < 7 ? day : 0) },
    ],
    difference: (a, b, day) => `${duration((b.hours - a.hours) * 60 * day)} difference in time in bed`,
    assumptions: [
      'Time in bed is not the same as time asleep.',
      'No reaction time, impairment or brain change is predicted from these hours.',
      'Study findings appear only on the day the study measured them.',
    ],
    reference: ['brainstem', 'thalamus', 'prefrontal'],
    day: { keys: ['hours', 'study', 'scroll', 'other'], minutes: (v) => ({ sleep: v.hours * 60, study: v.study, scroll: v.scroll, other: v.other }) },
    endpoints: [
      { day: 7, claim: 'restriction-dose', applies: (a, b) => Math.min(a.hours, b.hours) < 7 },
      { day: 14, claim: 'restriction-accumulates', applies: (a, b) => Math.min(a.hours, b.hours) <= 6 },
    ],
    series: { label: 'Time in bed, added up', unit: 'h', value: (v, day) => v.hours * day },
  },
};

export function defaults(id: string): Record<PatternId, Values> {
  const params = COMPARISONS[id].params;
  return { a: Object.fromEntries(params.map((x) => [x.key, x.a])), b: Object.fromEntries(params.map((x) => [x.key, x.b])) };
}

/** A new value for one input, kept in range and, for the day's activities, within 24 hours. */
export function change(id: string, values: Values, key: string, wanted: number): Values {
  const { params, day } = COMPARISONS[id];
  const param = params.find((x) => x.key === key)!;
  let value = Number.isFinite(wanted) ? Math.min(param.max, Math.max(param.min, wanted)) : values[key];
  if (day?.keys.includes(key)) {
    const unit = (k: string) => (k === 'hours' ? 60 : 1);
    const others = day.keys.filter((k) => k !== key).map((k) => values[k] * unit(k));
    // Rounded down to a whole step, so what is left over never pushes the day past 24 hours.
    value = Math.max(param.min, Math.min(value, Math.floor(room(others) / unit(key) / param.step) * param.step));
  }
  return { ...values, [key]: value };
}
