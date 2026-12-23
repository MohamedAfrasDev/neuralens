/** Lifestyle Lab choices kept in this browser: a plan, a custom day and what is being compared. */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { deviceStorage } from '../device-storage';
import type { Moved } from '../routine';
import { DAYS, dayTemplate, validDay, type DayId, type RoutineActivity } from './day';
import type { ImprovementPlan } from './plan';

interface Life {
  plan: ImprovementPlan | null;
  dayId: DayId;
  /** The person's own day; empty until they make one. */
  custom: RoutineActivity[];
  a: DayId;
  b: DayId;
  /** Scrolling allowed in routine B, or null to leave it as it is. */
  limit: number | null;
  moved: Moved;
  /** Activities ticked on a lesson, waiting to go into a plan. */
  picked: string[];
  set: (partial: Partial<Life>) => void;
  reset: () => void;
}

const START = { plan: null, dayId: 'student' as DayId, custom: [], a: 'student' as DayId, b: 'student' as DayId, limit: 30, moved: {}, picked: [] };

export const useLife = create<Life>()(
  persist(
    (set) => ({ ...START, set: (partial) => set(partial), reset: () => set(START) }),
    {
      name: 'neuro.lifestyle.v1',
      storage: deviceStorage(),
      partialize: ({ plan, dayId, custom, a, b, limit, moved, picked }) => ({ plan, dayId, custom, a, b, limit, moved, picked }),
      // Saved data can be old or edited by hand; anything that is not a possible day is dropped.
      merge: (saved, now) => {
        const s = (saved ?? {}) as Partial<Life>;
        const known = (id: unknown): id is DayId => id === 'custom' || DAYS.some((d) => d.id === id);
        return {
          ...now, ...s,
          custom: Array.isArray(s.custom) && validDay(s.custom) ? s.custom : [],
          dayId: known(s.dayId) ? s.dayId : START.dayId, a: known(s.a) ? s.a : START.a, b: known(s.b) ? s.b : START.b,
          picked: Array.isArray(s.picked) ? s.picked : [],
          plan: s.plan && Array.isArray(s.plan.items) && s.plan.items.length ? s.plan : null,
        };
      },
    },
  ),
);

export const dayList = (id: DayId, custom: RoutineActivity[]) => (id === 'custom' ? custom : dayTemplate(id)!.list);
