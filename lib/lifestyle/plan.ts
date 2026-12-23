/** A plan the person makes for themself. Days are for organising; they say nothing about the brain. */
import { strategyById, STRATEGIES } from './strategies';
import type { CategoryId } from './types';

export type ObjectiveId = 'move' | 'nutrition' | 'sleep' | 'digital' | 'learning' | 'rest';
export const OBJECTIVES: { id: ObjectiveId; name: string; about: string; category: CategoryId; icon: string; suggested: string[]; baseline: string }[] = [
  { id: 'move', name: 'Move more', about: 'Find movement you like.', category: 'move', icon: 'footprints', suggested: ['walk', 'enjoy', 'move-break', 'skill-move'], baseline: 'How do you usually move in a day?' },
  { id: 'nutrition', name: 'Understand food', about: 'Learn what different foods bring.', category: 'eat', icon: 'apple', suggested: ['groups', 'new-food', 'nutrient', 'water-near'], baseline: 'What do you already know about food groups?' },
  { id: 'sleep', name: 'Keep a sleep rhythm', about: 'Go to bed and get up at similar times.', category: 'sleep', icon: 'moon', suggested: ['same-time', 'screens-off', 'dim'], baseline: 'When do you usually go to bed and get up?' },
  { id: 'digital', name: 'Fewer interruptions', about: 'Decide when your phone gets your attention.', category: 'focus', icon: 'bell', suggested: ['batch', 'focus-block', 'swap', 'screens-off'], baseline: 'When does your phone interrupt you most?' },
  { id: 'learning', name: 'Learn better', about: 'Try study methods with research behind them.', category: 'learn', icon: 'lightbulb', suggested: ['self-test', 'space', 'one-task', 'skill-move'], baseline: 'How do you usually study?' },
  { id: 'rest', name: 'More rest', about: 'Make room for quiet and for people.', category: 'relax', icon: 'armchair', suggested: ['quiet', 'breathe', 'talk', 'next-step', 'chat', 'group'], baseline: 'When do you usually take a break?' },
];
export const objectiveById = (id: ObjectiveId) => OBJECTIVES.find((o) => o.id === id)!;

export type Mark = 'done' | 'skipped' | 'changed';
export interface PlanItem {
  id: string;
  /** The library entry it came from; missing for something the person wrote. */
  strategy?: string;
  title: string;
  instruction: string;
}
export interface ImprovementPlan {
  objective: ObjectiveId;
  baseline?: string;
  items: PlanItem[];
  /** yyyy-mm-dd */
  start: string;
  days: number;
  log: Record<string, Record<string, Mark>>;
  reflections: { date: string; text: string }[];
}

export const PLAN_DAYS = [7, 14, 30];
export const MAX_PLAN_DAYS = 90;
export const MAX_ITEMS = 6;

export const cleanDays = (n: number) => Math.min(MAX_PLAN_DAYS, Math.max(1, Math.round(Number.isFinite(n) ? n : 7)));
export const cleanText = (text: string, most: number) => text.replace(/\s+/g, ' ').trim().slice(0, most);

const itemFrom = (id: string): PlanItem => {
  const s = strategyById(id);
  return { id: s.id, strategy: s.id, title: s.title, instruction: s.instruction };
};

/** Null when there is nothing to do in it. */
export function createPlan(objective: ObjectiveId, strategies: string[], days: number, start: string, baseline = ''): ImprovementPlan | null {
  const known = [...new Set(strategies)].filter((id) => STRATEGIES.some((s) => s.id === id)).slice(0, MAX_ITEMS);
  if (!known.length || toDay(start) === null) return null;
  return { objective, items: known.map(itemFrom), days: cleanDays(days), start, log: {}, reflections: [], ...(cleanText(baseline, 300) && { baseline: cleanText(baseline, 300) }) };
}

/** A calendar day as a whole number, so counting days is not upset by clock changes. */
export function toDay(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;
  const at = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Date(at).toISOString().slice(0, 10) === date ? at / 86_400_000 : null;
}
export const fromDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

export const planDates = (plan: ImprovementPlan) => Array.from({ length: plan.days }, (_, i) => fromDay(toDay(plan.start)! + i));

/** Day 1 is the start date; below 1 is before it and above `days` is after it. */
export const dayNumber = (plan: ImprovementPlan, date: string) => toDay(date)! - toDay(plan.start)! + 1;

export function markItem(plan: ImprovementPlan, date: string, item: string, mark: Mark | null): ImprovementPlan {
  const n = toDay(date) === null ? 0 : dayNumber(plan, date);
  if (n < 1 || n > plan.days || !plan.items.some((i) => i.id === item)) return plan;
  const day = { ...plan.log[date] };
  if (mark) day[item] = mark;
  else delete day[item];
  const log = { ...plan.log, [date]: day };
  if (!Object.keys(day).length) delete log[date];
  return { ...plan, log };
}

export function editItem(plan: ImprovementPlan, id: string, change: { title: string; instruction: string }): ImprovementPlan {
  const title = cleanText(change.title, 80);
  if (!title) return plan;
  return { ...plan, items: plan.items.map((i) => (i.id === id ? { ...i, title, instruction: cleanText(change.instruction, 240) } : i)) };
}
export function addItem(plan: ImprovementPlan, item: string | { title: string; instruction: string }): ImprovementPlan {
  if (plan.items.length >= MAX_ITEMS) return plan;
  if (typeof item === 'string') return plan.items.some((i) => i.id === item) || !STRATEGIES.some((s) => s.id === item) ? plan : { ...plan, items: [...plan.items, itemFrom(item)] };
  const title = cleanText(item.title, 80);
  if (!title) return plan;
  let n = 1;
  while (plan.items.some((i) => i.id === `own-${n}`)) n++;
  return { ...plan, items: [...plan.items, { id: `own-${n}`, title, instruction: cleanText(item.instruction, 240) }] };
}
/** What was recorded for it stays recorded; the last activity cannot be taken out. */
export const removeItem = (plan: ImprovementPlan, id: string): ImprovementPlan =>
  plan.items.length > 1 ? { ...plan, items: plan.items.filter((i) => i.id !== id) } : plan;

export function reflect(plan: ImprovementPlan, date: string, text: string): ImprovementPlan {
  const clean = cleanText(text, 500);
  const others = plan.reflections.filter((r) => r.date !== date);
  return { ...plan, reflections: clean ? [...others, { date, text: clean }] : others };
}

/** Counts of what was marked. Days with nothing marked are left as not recorded. */
export function planCounts(plan: ImprovementPlan) {
  const marks = Object.values(plan.log).flatMap((d) => Object.values(d));
  const count = (m: Mark) => marks.filter((x) => x === m).length;
  return { done: count('done'), changed: count('changed'), skipped: count('skipped'), daysRecorded: Object.keys(plan.log).length, days: plan.days };
}
