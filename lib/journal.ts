/** A private journal kept in this browser only. Nothing is sent anywhere. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface DayEntry {
  /** Local date, yyyy-mm-dd. One entry per day. */
  date: string;
  scrollMinutes?: number;
  sleepHours?: number;
  focusSessions?: number;
  /** Self-rated, 1 to 5. */
  focus?: number;
  /** The person's own words. */
  note?: string;
}

export interface ExperimentEntry {
  at: string;
  experiment: string;
  /** Headline numbers as shown on the results screen. */
  stats: [string, string][];
  /** The one comparable number, when the experiment has one. */
  value?: { label: string; ms: number };
}

interface Journal {
  days: DayEntry[];
  experiments: ExperimentEntry[];
  saveDay: (day: DayEntry) => void;
  saveExperiment: (entry: ExperimentEntry) => void;
  clear: () => void;
}

/** Merges into any entry already there for that date, newest date last. */
export function upsertDay(days: readonly DayEntry[], day: DayEntry): DayEntry[] {
  const given = Object.fromEntries(Object.entries(day).filter(([, v]) => v !== undefined)) as DayEntry;
  const existing = days.find((d) => d.date === day.date);
  return [...days.filter((d) => d.date !== day.date), { ...existing, ...given }].sort((a, b) => a.date.localeCompare(b.date));
}

export const today = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const useJournal = create<Journal>()(
  persist(
    (set) => ({
      days: [],
      experiments: [],
      saveDay: (day) => set((s) => ({ days: upsertDay(s.days, day) })),
      // The same attempt saved twice (after leaving and returning) is kept once.
      saveExperiment: (entry) =>
        set((s) =>
          s.experiments.some((e) => e.experiment === entry.experiment && JSON.stringify(e.stats) === JSON.stringify(entry.stats))
            ? s
            : { experiments: [...s.experiments, entry].slice(-200) },
        ),
      clear: () => set({ days: [], experiments: [] }),
    }),
    { name: 'neuro.journal.v1' },
  ),
);
