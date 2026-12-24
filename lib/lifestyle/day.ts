/**
 * One 24-hour day as a list of activities. Pure arithmetic with one rule: at any minute there is at most
 * one activity, or two that a person can really do together. Nothing here says a day is good or bad.
 */
import type { VisualizationDefinition } from './types';
import type { Moved, Purpose } from '@/lib/routine';

export const DAY = 1440;
export const STEP = 15;

export type Kind = 'sleep' | 'meal' | 'walk' | 'sport' | 'study' | 'work' | 'reading' | 'scrolling' | 'social' | 'rest' | 'hobby' | 'travel';
export type MetricId = 'sleep' | 'movement' | 'study' | 'scrolling' | 'breaks';

export interface RoutineActivity {
  id: string;
  kind: Kind;
  /** Minutes after midnight. */
  start: number;
  duration: number;
}

/** One moment of an explanation. The order is for telling it, not for when things happen in a brain. */
export interface Beat {
  title: string;
  simple: string;
  visual: VisualizationDefinition;
  claim: string;
}

export interface KindInfo {
  name: string;
  icon: string;
  colour: string;
  metric?: MetricId;
  usual: number;
  beats: Beat[];
  learn: { label: string; hash: string };
}

const b = (title: string, simple: string, claim: string, primary: VisualizationDefinition['primary'], supporting: VisualizationDefinition['supporting'] = [], view: VisualizationDefinition['view'] = 'left'): Beat => ({ title, simple, claim, visual: { primary, supporting, view } });

export const KINDS: Record<Kind, KindInfo> = {
  sleep: { name: 'Sleep', icon: 'moon', colour: '#5d6785', metric: 'sleep', usual: 480, learn: { label: 'See the stages of a night', hash: '#/lifestyle/sleep/stages' }, beats: [
    b('Handing over', 'Deep parts of the brain that keep you awake step back.', 'sleep-switch', ['awake', 'relay'], ['clock']),
    b('Round and round', 'Light sleep, deep sleep and dream-rich sleep take turns.', 'sleep-stages', ['relay', 'awake'], [], { azimuth: -120, elevation: 8 }),
    b('Going back over the day', 'Some of what you learned may be practised again. This may help it last.', 'sleep-memory', ['memory'], ['relay'], { azimuth: -60, elevation: -4 }),
  ] },
  meal: { name: 'Meal', icon: 'utensils', colour: '#a8683a', usual: 30, learn: { label: 'Follow food to the brain', hash: '#/lifestyle/eat/journey' }, beats: [
    b('From plate to parts', 'Digestion breaks food into pieces small enough to enter the blood.', 'food-digest', ['body'], ['clock']),
    b('A steady supply', 'Food is broken down. Glucose from it is the brain’s main fuel, and its level is kept steady.', 'food-glucose', ['clock'], ['body', 'awake'], { azimuth: -110, elevation: 2 }),
  ] },
  walk: { name: 'Walking', icon: 'footprints', colour: '#35688f', metric: 'movement', usual: 30, learn: { label: 'Learn about walking', hash: '#/lifestyle/move/walking' }, beats: [
    b('Sending each step', 'Your brain sends signals for the movement and feels the ground.', 'move-cerebellum', ['motor', 'touch'], ['balance'], { azimuth: -70, elevation: 34 }),
    b('Keeping balance', 'The cerebellum helps time and correct each step.', 'move-cerebellum', ['balance'], ['motor'], { azimuth: -140, elevation: 0 }),
  ] },
  sport: { name: 'Sport or exercise', icon: 'volleyball', colour: '#1d4b7a', metric: 'movement', usual: 60, learn: { label: 'Learn about sport', hash: '#/lifestyle/move/sport' }, beats: [
    b('Choosing and adjusting', 'Your brain sends the movements and keeps correcting them as you go.', 'move-cerebellum', ['motor', 'balance'], ['seeing'], { azimuth: -50, elevation: 36 }),
    b('Working harder', 'Your heart beats faster and blood flow to the brain changes.', 'move-flow', ['motor', 'body'], ['awake'], { azimuth: -75, elevation: 18 }),
    b('Practised moves', 'Actions you repeat need less and less thought.', 'skill-plasticity', ['habits'], ['balance', 'motor'], { azimuth: -95, elevation: 10 }),
  ] },
  study: { name: 'Study', icon: 'book-open', colour: '#3f6d4d', metric: 'study', usual: 90, learn: { label: 'Try active recall', hash: '#/lifestyle/learn/recall' }, beats: [
    b('Holding the task', 'You keep in mind what you are trying to learn.', 'goal', ['goals'], ['attention'], { azimuth: -120, elevation: 20 }),
    b('Making memories', 'The hippocampus helps form new memories.', 'learn-recall', ['memory'], ['goals'], { azimuth: -80, elevation: -4 }),
  ] },
  work: { name: 'Work', icon: 'briefcase', colour: '#5c7a45', metric: 'study', usual: 120, learn: { label: 'Try a quiet session', hash: '#/lifestyle/focus/deep-focus' }, beats: [
    b('Keeping to the goal', 'You hold the aim in mind while other things compete.', 'goal', ['goals'], ['clashes'], { azimuth: -120, elevation: 20 }),
    b('Switching jobs', 'Each change of task means loading new rules.', 'switch-cost', ['clashes', 'goals'], ['attention'], { azimuth: -150, elevation: 24 }),
  ] },
  reading: { name: 'Reading', icon: 'book', colour: '#2f7a6b', usual: 30, learn: { label: 'Learn about reading', hash: '#/lifestyle/learn/reading' }, beats: [
    b('Marks become words', 'A part of the visual system learned to recognise words.', 'learn-reading', ['reading'], ['seeing'], { azimuth: -80, elevation: -16 }),
    b('Words become meaning', 'Language areas join the words together.', 'people-language', ['hearing', 'speech'], ['reading']),
  ] },
  scrolling: { name: 'Scrolling', icon: 'smartphone', colour: '#b3381a', metric: 'scrolling', usual: 45, learn: { label: 'Learn about scrolling', hash: '#/lifestyle/focus/scrolling' }, beats: [
    b('Something new', 'Each swipe brings a new picture, and your attention follows.', 'attention-systems', ['seeing', 'attention'], [], { azimuth: -35, elevation: 24 }),
    b('Worth another look?', 'Your brain learns what is worth seeking again. That is true of many things, not only phones.', 'reward-circuit', ['reward'], ['goals', 'habits'], { azimuth: -110, elevation: 4 }),
  ] },
  social: { name: 'Time with people', icon: 'message-circle', colour: '#a2486b', usual: 45, learn: { label: 'Learn about conversation', hash: '#/lifestyle/connect/conversation' }, beats: [
    b('Hearing and speaking', 'You follow the words and get your answer ready.', 'people-language', ['hearing', 'speech']),
    b('Understanding each other', 'You work out what someone else thinks and feels.', 'people-minds', ['people'], ['self', 'feelings'], { azimuth: -65, elevation: 20 }),
  ] },
  rest: { name: 'Quiet rest', icon: 'armchair', colour: '#7c6ca8', metric: 'breaks', usual: 15, learn: { label: 'See ways to take a break', hash: '#/lifestyle/relax/recover' }, beats: [
    b('Stepping back', 'After a short break people often feel a little fresher.', 'stress-breaks', ['body'], ['awake']),
  ] },
  hobby: { name: 'Hobby', icon: 'palette', colour: '#8a6d1d', usual: 60, learn: { label: 'Learn about new skills', hash: '#/lifestyle/learn/new-skill' }, beats: [
    b('Hands and practice', 'Repeating something you enjoy builds skill.', 'skill-plasticity', ['habits', 'motor'], ['goals'], { azimuth: -75, elevation: 26 }),
  ] },
  travel: { name: 'Travel', icon: 'bus', colour: '#6b6558', usual: 30, learn: { label: 'Explore the brain', hash: '#/explorer' }, beats: [
    b('Finding the way', 'You keep the route in mind and watch the road.', 'attention-systems', ['attention', 'seeing'], ['memory'], { azimuth: -40, elevation: 30 }),
  ] },
};
export const KIND_IDS = Object.keys(KINDS) as Kind[];

/** Pairs people really do at the same time. Everything else has to take turns. */
const TOGETHER = new Set(['meal+social', 'scrolling+meal', 'social+walk', 'social+sport', 'reading+travel', 'scrolling+travel', 'social+travel', 'rest+social', 'hobby+social', 'social+study'].map((p) => p.split('+').sort().join('+')));
export const compatible = (x: Kind, y: Kind) => TOGETHER.has([x, y].sort().join('+'));

const end = (x: { start: number; duration: number }) => x.start + x.duration;
const overlap = (x: { start: number; duration: number }, y: { start: number; duration: number }) => Math.min(end(x), end(y)) > Math.max(x.start, y.start);

/** Can this activity be in the day with all the others where they are? */
export function fits(others: readonly RoutineActivity[], item: RoutineActivity): boolean {
  if (!Number.isFinite(item.start) || !Number.isFinite(item.duration)) return false;
  if (item.start < 0 || item.duration < STEP || end(item) > DAY) return false;
  const beside = others.filter((o) => o.id !== item.id && overlap(o, item));
  if (beside.some((o) => !compatible(o.kind, item.kind))) return false;
  // Two at once is the most: no two of the neighbours may also share a minute inside this one.
  return !beside.some((x, i) => beside.slice(i + 1).some((y) => overlap(x, y) && overlap({ start: Math.max(x.start, y.start), duration: Math.min(end(x), end(y)) - Math.max(x.start, y.start) }, item)));
}

export const validDay = (list: readonly RoutineActivity[]) =>
  new Set(list.map((x) => x.id)).size === list.length && list.every((x) => x.kind in KINDS && fits(list, x));

export const sorted = (list: readonly RoutineActivity[]) => [...list].sort((x, y) => x.start - y.start || y.duration - x.duration || x.id.localeCompare(y.id));
const snap = (n: number) => Math.round(n / STEP) * STEP;

/** The closest start to the wanted one at which the activity fits, or null if the day has no room. */
export function nearestStart(list: readonly RoutineActivity[], item: RoutineActivity, wanted: number): number | null {
  const from = Math.min(DAY - item.duration, Math.max(0, snap(Number.isFinite(wanted) ? wanted : 0)));
  for (let d = 0; d <= DAY; d += STEP) {
    for (const start of d ? [from + d, from - d] : [from]) if (fits(list, { ...item, start })) return start;
  }
  return null;
}

export function moveActivity(list: readonly RoutineActivity[], id: string, wanted: number): RoutineActivity[] {
  const item = list.find((x) => x.id === id);
  if (!item) return [...list];
  const start = nearestStart(list, item, wanted);
  return start === null ? [...list] : sorted(list.map((x) => (x.id === id ? { ...x, start } : x)));
}

/** The longest that fits, up to what was asked for. */
export function resizeActivity(list: readonly RoutineActivity[], id: string, wanted: number): RoutineActivity[] {
  const item = list.find((x) => x.id === id);
  if (!item || !Number.isFinite(wanted)) return [...list];
  for (let duration = Math.max(STEP, snap(Math.min(wanted, DAY - item.start))); duration >= STEP; duration -= STEP) {
    if (fits(list, { ...item, duration })) return sorted(list.map((x) => (x.id === id ? { ...x, duration } : x)));
  }
  return [...list];
}

export const removeActivity = (list: readonly RoutineActivity[], id: string) => list.filter((x) => x.id !== id);

export const newId = (list: readonly RoutineActivity[]) => {
  let n = list.length + 1;
  while (list.some((x) => x.id === `a${n}`)) n++;
  return `a${n}`;
};

/** Adds near the wanted time, shorter if the gaps are small. Null when the day is full. */
export function addActivity(list: readonly RoutineActivity[], kind: Kind, wanted: number): { list: RoutineActivity[]; id: string } | null {
  const id = newId(list);
  for (let duration = KINDS[kind].usual; duration >= STEP; duration -= STEP) {
    const item = { id, kind, start: 0, duration };
    // Prefer free time; only then share a slot with something compatible.
    const free = nearestFree(list, item, wanted);
    const start = free ?? (duration === STEP ? nearestStart(list, item, wanted) : null);
    if (start !== null) return { list: sorted([...list, { ...item, start }]), id };
  }
  return null;
}
function nearestFree(list: readonly RoutineActivity[], item: RoutineActivity, wanted: number): number | null {
  const alone = (start: number) => fits(list, { ...item, start }) && !list.some((o) => overlap(o, { ...item, start }));
  const from = Math.min(DAY - item.duration, Math.max(0, snap(wanted)));
  for (let d = 0; d <= DAY; d += STEP) for (const start of d ? [from + d, from - d] : [from]) if (alone(start)) return start;
  return null;
}

/** Minutes covered by any of these, counting shared minutes once. */
export function covered(list: readonly { start: number; duration: number }[]): number {
  let total = 0;
  let reach = 0;
  for (const x of [...list].sort((p, q) => p.start - q.start)) {
    const from = Math.max(reach, x.start);
    total += Math.max(0, end(x) - from);
    reach = Math.max(reach, end(x));
  }
  return total;
}

export const METRICS: Record<MetricId, string> = { sleep: 'Time set aside for sleep', movement: 'Movement', study: 'Study and work', scrolling: 'Scrolling', breaks: 'Quiet rest' };
export const METRIC_IDS = Object.keys(METRICS) as MetricId[];

export function totals(list: readonly RoutineActivity[]) {
  const by = Object.fromEntries(METRIC_IDS.map((m) => [m, covered(list.filter((x) => KINDS[x.kind].metric === m))])) as Record<MetricId, number>;
  const allocated = covered(list);
  const sum = list.reduce((n, x) => n + x.duration, 0);
  return { ...by, allocated, free: DAY - allocated, shared: sum - allocated };
}

/** What is going on at a minute. The longer activity leads and the other goes along with it. */
export function activeAt(list: readonly RoutineActivity[], minute: number): RoutineActivity[] {
  return list.filter((x) => minute >= x.start && minute < end(x)).sort((x, y) => y.duration - x.duration || x.start - y.start);
}

export function beatAt(item: RoutineActivity, minute: number): { beat: Beat; index: number } {
  const { beats } = KINDS[item.kind];
  const index = Math.min(beats.length - 1, Math.max(0, Math.floor(((minute - item.start) / item.duration) * beats.length)));
  return { beat: beats[index], index };
}

/** Which row each activity is drawn in, so two at once never cover each other. */
export function lanes(list: readonly RoutineActivity[]): Map<string, number> {
  const lane = new Map<string, number>();
  for (const x of sorted(list)) lane.set(x.id, list.some((o) => o.id !== x.id && lane.get(o.id) === 0 && overlap(o, x)) ? 1 : 0);
  return lane;
}

/** Cuts scrolling to a total, latest first. The time it frees is left unallocated. */
export function limitScrolling(list: readonly RoutineActivity[], total: number): RoutineActivity[] {
  let extra = Math.max(0, list.filter((x) => x.kind === 'scrolling').reduce((n, x) => n + x.duration, 0) - Math.max(0, snap(total)));
  const out: RoutineActivity[] = [];
  for (const x of [...sorted(list)].reverse()) {
    if (x.kind !== 'scrolling' || !extra) out.push(x);
    else {
      const cut = Math.min(extra, x.duration);
      extra -= cut;
      if (x.duration > cut) out.push({ ...x, duration: x.duration - cut });
    }
  }
  return sorted(out);
}

/** What a purpose given to freed time looks like in a day. "Other" has no kind, so it stays unallocated. */
const PURPOSE_KIND: Partial<Record<Purpose, Kind>> = { Movement: 'walk', 'Study or work': 'study', Rest: 'rest', Reading: 'reading', 'Social time': 'social', Hobbies: 'hobby' };

/**
 * Puts purposes into the minutes that cutting scrolling freed, so tables, charts and timelines all read one
 * schedule. Only freed minutes are filled, and never on top of something that cannot share the time.
 */
export function redistribute(original: readonly RoutineActivity[], limited: readonly RoutineActivity[], moved: Moved) {
  const gaps = original
    .filter((x) => x.kind === 'scrolling')
    .flatMap((x) => {
      const kept = limited.find((y) => y.id === x.id)?.duration ?? 0;
      return kept < x.duration ? [{ start: x.start + kept, duration: x.duration - kept }] : [];
    })
    .sort((p, q) => p.start - q.start);
  const list = [...limited];
  let unplaced = 0;
  for (const [purpose, minutes] of Object.entries(moved) as [Purpose, number][]) {
    let left = snap(minutes);
    const kind = PURPOSE_KIND[purpose];
    for (const gap of kind ? gaps : []) {
      const duration = Math.min(left, gap.duration);
      if (duration < STEP) continue;
      const item = { id: newId(list), kind: kind!, start: gap.start, duration };
      if (!fits(list, item)) continue;
      list.push(item);
      gap.start += duration;
      gap.duration -= duration;
      left -= duration;
    }
    if (kind) unplaced += left;
  }
  return { list: sorted(list), unplaced };
}

/** The difference between two routines in one sentence, worked out and never typed in. */
export function difference(what: string, a: number, b: number, days: number): string {
  if (days === 0) return 'Day zero: nothing has added up yet.';
  const total = (b - a) * days;
  const span = `over ${days} ${days === 1 ? 'day' : 'days'}`;
  const thing = what.toLowerCase();
  if (!total) return `The same ${thing} ${span}.`;
  const size = Math.abs(total);
  if (size % 60) return `${Math.floor(size / 60) ? `${Math.floor(size / 60)} h ` : ''}${size % 60} min ${total < 0 ? 'less' : 'more'} ${thing} ${span}.`;
  return `${size / 60} ${total < 0 ? 'fewer' : 'more'} ${size === 60 ? 'hour' : 'hours'} of ${thing} ${span}.`;
}

/** 0 by day, 1 at night, easing over dawn and dusk. A picture of the light outside, nothing more. */
export function nightness(minute: number): number {
  const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
  return minute < 720 ? 1 - ease((minute - 315) / 120) : ease((minute - 1065) / 120);
}

export type DayId = 'student' | 'work' | 'rest' | 'custom';
export interface RoutineTemplate { id: DayId; name: string; about: string; list: RoutineActivity[] }

const build = (...rows: [Kind, string, number][]): RoutineActivity[] =>
  rows.map(([kind, at, duration], i) => ({ id: `a${i + 1}`, kind, duration, start: Number(at.slice(0, 2)) * 60 + Number(at.slice(3)) }));

/** Invented days for exploring. None is a recommendation, and none is meant as healthy or unhealthy. */
export const DAYS: RoutineTemplate[] = [
  { id: 'student', name: 'Student day', about: 'School, homework, a game and some phone time.', list: build(['sleep', '00:00', 405], ['meal', '07:00', 30], ['travel', '07:30', 30], ['study', '08:00', 240], ['meal', '12:00', 45], ['social', '12:00', 45], ['study', '13:00', 90], ['travel', '14:30', 30], ['rest', '15:15', 30], ['sport', '16:00', 60], ['study', '17:30', 75], ['meal', '19:00', 45], ['scrolling', '20:00', 90], ['reading', '21:45', 30], ['sleep', '22:30', 90]) },
  { id: 'work', name: 'Workday', about: 'A job with a commute and an evening at home.', list: build(['sleep', '00:00', 375], ['meal', '06:45', 30], ['travel', '07:30', 60], ['scrolling', '07:45', 30], ['work', '08:30', 210], ['meal', '12:15', 45], ['walk', '13:00', 30], ['work', '13:30', 210], ['travel', '17:00', 60], ['social', '18:30', 60], ['meal', '19:30', 45], ['scrolling', '20:30', 75], ['hobby', '21:45', 45], ['sleep', '23:00', 60]) },
  { id: 'rest', name: 'Rest day', about: 'A slower day with friends and time outside.', list: build(['sleep', '00:00', 480], ['meal', '08:30', 45], ['reading', '09:30', 60], ['walk', '11:00', 75], ['social', '11:00', 75], ['meal', '12:45', 60], ['rest', '14:00', 60], ['hobby', '15:30', 105], ['scrolling', '17:30', 45], ['meal', '19:00', 60], ['social', '19:00', 60], ['reading', '21:00', 45], ['sleep', '22:30', 90]) },
];
export const dayTemplate = (id: DayId) => DAYS.find((d) => d.id === id);
