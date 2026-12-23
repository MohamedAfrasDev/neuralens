/** What can be recorded, where each number comes from, and how gaps are kept as gaps. */
import type { DayEntry, ExperimentEntry } from '../journal';
import { opportunity, parseClock } from './sleep';
import { fromDay, planCounts, toDay, type ImprovementPlan } from './plan';

export type Source = 'entered' | 'planned' | 'measured';
export const SOURCES: Record<Source | 'imported', { name: string; about: string }> = {
  entered: { name: 'You entered this', about: 'Typed in by you.' },
  planned: { name: 'Planned', about: 'From your plan or day. It has not happened yet, or was not recorded.' },
  measured: { name: 'Measured by NeuraLens', about: 'From your answers in an activity here.' },
  imported: { name: 'Imported (not available yet)', about: 'A place for data from other apps in future. Nothing is imported today.' },
};

type NumberKey = 'moveSessions' | 'moveMinutes' | 'studySessions' | 'scrollMinutes' | 'learning' | 'breaks' | 'drinks' | 'feeling';
export interface RecordField { key: NumberKey; label: string; unit: string; min: number; max: number; step: number }
export const RECORD_FIELDS: RecordField[] = [
  { key: 'moveSessions', label: 'Movement sessions', unit: '', min: 0, max: 20, step: 1 },
  { key: 'moveMinutes', label: 'Time moving', unit: 'min', min: 0, max: 1440, step: 5 },
  { key: 'studySessions', label: 'Study sessions', unit: '', min: 0, max: 30, step: 1 },
  { key: 'learning', label: 'Learning activities', unit: '', min: 0, max: 30, step: 1 },
  { key: 'scrollMinutes', label: 'Time on your phone', unit: 'min', min: 0, max: 1440, step: 5 },
  { key: 'breaks', label: 'Quiet breaks', unit: '', min: 0, max: 30, step: 1 },
  { key: 'drinks', label: 'Cups of water, if you want to note them', unit: '', min: 0, max: 40, step: 1 },
  { key: 'feeling', label: 'How the day felt, 1 to 5', unit: '', min: 1, max: 5, step: 1 },
];

/** Typed text as a value that can be kept, or nothing. */
export function readNumber(field: RecordField, text: string | undefined): number | undefined {
  if (!text?.trim()) return undefined;
  const n = Number(text);
  return Number.isFinite(n) && n >= field.min && n <= field.max ? n : undefined;
}

/** Hours set aside for sleep, only when both times are there. */
export function sleepHours(day: DayEntry): number | undefined {
  const bed = parseClock(day.bedtime);
  const wake = parseClock(day.wakeTime);
  return bed === null || wake === null || bed === wake ? undefined : opportunity(bed, wake) / 60;
}

/** The last `count` calendar days, with nothing where nothing was recorded. */
export function daily(days: readonly DayEntry[], value: (d: DayEntry) => number | undefined, end: string, count: number): { date: string; value: number | null }[] {
  const last = toDay(end)!;
  const by = new Map(days.map((d) => [d.date, value(d)]));
  return Array.from({ length: count }, (_, i) => {
    const date = fromDay(last - count + 1 + i);
    return { date, value: by.get(date) ?? null };
  });
}

/** Total over recorded days only, and how many days that is. */
export function recorded(rows: readonly { value: number | null }[]) {
  const values = rows.flatMap((r) => (r.value === null ? [] : [r.value]));
  return { days: values.length, total: values.reduce((a, b) => a + b, 0) };
}

export interface Exported { app: 'NeuraLens'; exported: string; days: DayEntry[]; experiments: ExperimentEntry[]; plan: ImprovementPlan | null; sources: Record<string, string> }
export const exportAll = (days: DayEntry[], experiments: ExperimentEntry[], plan: ImprovementPlan | null, now: string): Exported => ({
  app: 'NeuraLens', exported: now, days, experiments, plan,
  sources: { days: SOURCES.entered.name, experiments: SOURCES.measured.name, plan: plan ? `${SOURCES.planned.name}; marks entered by you (${planCounts(plan).daysRecorded} days)` : 'none' },
});
