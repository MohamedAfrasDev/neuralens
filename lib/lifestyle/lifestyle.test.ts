import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import manifest from '@/public/assets/brain-regions.json';
import { claimById, EVIDENCE_LABEL, STUDIES, type Study } from '@/lib/claims';
import { formatRoute, parseRoute } from '@/lib/route';
import { choose, current, validPath } from '@/lib/graph';
import { duration } from '@/lib/compare';
import { today, upsertDay } from '@/lib/journal';
import { fit, reassign } from '@/lib/routine';
import { GUIDES } from '@/lib/experiment-guides';
import { LIFE_CLAIMS, LIFE_STUDIES } from './evidence';
import { BRAIN_SYSTEMS, type SystemId } from './systems';
import { CATEGORIES, EXPERIMENT_CONNECTIONS, isTopic, TOPICS, topicFor, topicsOf } from './topics';
import { STRATEGIES, strategyById } from './strategies';
import { STORIES, storyById } from './stories';
import { DRAWN_AT, PATHWAYS, PATHWAY_LIST, describePicture } from './pathways';
import { FOODS, FOOD_GROUPS, mealSummary, NUTRIENT_IDS, type NutrientId, NUTRIENTS, searchFoods } from './foods';
import { clockGap, clockPart, clockText, describeSleep, NIGHT, NIGHT_LENGTH, opportunity, parseClock, schematicWave, stageAt, STAGES } from './sleep';
import * as day from './day';
import * as plan from './plan';
import { daily, exportAll, readNumber, RECORD_FIELDS, recorded, sleepHours } from './records';
import { brainFor, GHOST } from './visual';
import { CATEGORY_ICON, hasIcon } from '@/components/lifestyle/life-icon';
import { hasFoodArt } from '@/components/lifestyle/food-art';

const atlas = JSON.stringify(manifest);

describe('lifestyle content', () => {
  const claims = [
    ...TOPICS.flatMap((t) => [...(t.claims ?? []), ...t.mechanisms.map((m) => m.claim), ...(t.milestones ?? []).map((m) => m.claim)]),
    ...STRATEGIES.map((s) => s.claim),
    ...FOODS.flatMap((f) => f.claims),
    ...NUTRIENT_IDS.flatMap((n) => NUTRIENTS[n].claims),
    ...PATHWAY_LIST.flatMap((p) => p.stages.flatMap((s) => [...s.claims, ...(s.branch?.claims ?? [])])),
    ...STORIES.flatMap((s) => s.nodes.flatMap((n) => [...n.claims, ...n.choices.flatMap((c) => c.claim ?? [])])),
    ...Object.values(day.KINDS).flatMap((k) => k.beats.map((b) => b.claim)),
  ];
  it('has eight categories, each with lessons that have an explanation, a limit and something to try', () => {
    expect(CATEGORIES.map((c) => c.name)).toEqual(['Move', 'Eat', 'Drink', 'Sleep', 'Relax', 'Learn', 'Connect', 'Focus']);
    for (const c of CATEGORIES) expect(topicsOf(c.id).length).toBeGreaterThan(2);
    for (const t of TOPICS) {
      expect(t.mechanisms.length, t.id).toBeGreaterThan(0);
      expect(t.limits.length, t.id).toBeGreaterThan(0);
      expect(t.strategies.map(strategyById).length, t.id).toBeGreaterThan(0);
    }
    expect(new Set(TOPICS.map((t) => `${t.category}/${t.id}`)).size).toBe(TOPICS.length);
  });
  it('names a real claim with a study for every statement', () => {
    for (const id of claims) expect(STUDIES[claimById(id).study], id).toBeTruthy();
    expect(LIFE_CLAIMS.filter((c) => !claims.includes(c.id)).map((c) => c.id)).toEqual([]);
  });
  it('gives every claim a known kind, a source link, a population, limits and a check date', () => {
    for (const c of LIFE_CLAIMS) {
      const s = LIFE_STUDIES[c.study as keyof typeof LIFE_STUDIES] as Study;
      expect(EVIDENCE_LABEL[c.type], c.id).toBeTruthy();
      expect(Boolean(s.doi) !== Boolean(s.url), c.id).toBe(true);
      expect(s.population && s.limitations && c.science, c.id).toBeTruthy();
      expect(c.review.checked).toMatch(/^\d{4}-\d\d-\d\d$/);
    }
    expect(new Set(LIFE_CLAIMS.map((c) => c.id)).size).toBe(LIFE_CLAIMS.length);
  });
  it('only lights parts the 3D model has', () => {
    for (const [id, s] of Object.entries(BRAIN_SYSTEMS)) for (const part of s.ids) expect(atlas.includes(`"${part}"`), `${id} ${part}`).toBe(true);
    for (const s of STORIES) for (const n of s.nodes) for (const id of [...n.primary, ...n.supporting]) expect(BRAIN_SYSTEMS[id as SystemId], `${s.id} ${id}`).toBeTruthy();
  });
  it('makes no forbidden promise', () => {
    const text = JSON.stringify([TOPICS, STRATEGIES, FOODS, NUTRIENTS, PATHWAY_LIST, STORIES, day.KINDS, LIFE_CLAIMS]).toLowerCase();
    for (const phrase of ['boosts your', 'brain health score', 'superfood', 'cures', 'guaranteed', 'detox', 'smarter brain', 'you should lose']) expect(text).not.toContain(phrase);
  });
  it('links only to places that exist', () => {
    for (const t of TOPICS) for (const l of t.links ?? []) {
      const route = parseRoute(l.hash);
      expect(route && formatRoute(route), l.hash).toBe(l.hash);
    }
    for (const k of Object.values(day.KINDS)) expect(formatRoute(parseRoute(k.learn.hash)!)).toBe(k.learn.hash);
    for (const c of EXPERIMENT_CONNECTIONS) expect(isTopic(c.category, c.topic)).toBe(true);
    expect(EXPERIMENT_CONNECTIONS.map((c) => c.experiment).sort()).toEqual(GUIDES.map((g) => g.id).sort());
    for (const t of TOPICS) if (t.widget?.startsWith('story:')) expect(storyById(t.widget.slice(6)), t.id).toBeTruthy();
  });
});

describe('lifestyle routes', () => {
  it('round-trips every page and lesson', () => {
    for (const page of ['day', 'compare', 'plan', 'progress']) expect(formatRoute(parseRoute(`#/lifestyle/${page}`)!)).toBe(`#/lifestyle/${page}`);
    for (const t of TOPICS) expect(formatRoute(parseRoute(`#/lifestyle/${t.category}/${t.id}`)!)).toBe(`#/lifestyle/${t.category}/${t.id}`);
  });
  it('falls back safely on unknown places', () => {
    expect(parseRoute('#/lifestyle/nonsense')).toMatchObject({ lifePage: 'home', lifeTopic: null });
    expect(parseRoute('#/lifestyle/move/nonsense')).toMatchObject({ lifePage: 'move', lifeTopic: null });
    expect(parseRoute('#/lifestyle/day/walking')).toMatchObject({ lifePage: 'day', lifeTopic: null });
    expect(topicFor('move', null).id).toBe('walking');
  });
});

describe('visual controller', () => {
  const walking = topicFor('move', 'walking').visual;
  it('turns a lesson into marked parts and opens the surface only when needed', () => {
    const shown = brainFor(walking, false);
    expect(shown.primary).toContain('dk_lh_precentral');
    expect(shown.supporting).toContain('dk_rh_postcentral');
    // Motor cortex, touch and cerebellum are all on the outside, so nothing is turned to glass.
    expect(shown.opacity).toBe(1);
    expect(brainFor(topicFor('move', 'running').visual, false).opacity).toBe(GHOST);
    expect(brainFor({ primary: ['attention', 'goals'], view: 'left' }, false).opacity).toBe(1);
  });
  it('brings one system forward and returns to the lesson afterwards', () => {
    const one = brainFor(walking, false, 'touch');
    expect(one.labels.map((l) => l.name)).toEqual([BRAIN_SYSTEMS.touch.tag]);
    expect(one.supporting).toContain('dk_lh_precentral');
    expect(brainFor(walking, false, null)).toEqual(brainFor(walking, false));
    expect(brainFor(walking, false, 'feelings')).toEqual(brainFor(walking, false));
  });
  it('uses anatomical names in Science mode', () => expect(brainFor(walking, true).labels[0].name).toBe(BRAIN_SYSTEMS.motor.name));
});

describe('stories', () => {
  it('can be finished from every point', () => {
    for (const s of STORIES) {
      const reached = new Set<string>();
      const walk = (id: string, seen: string[]) => {
        if (seen.includes(id)) return;
        const node = s.nodes.find((n) => n.id === id);
        expect(node, `${s.id} ${id}`).toBeTruthy();
        reached.add(id);
        node!.choices.forEach((c) => walk(c.to, [...seen, id]));
      };
      walk(s.start, []);
      expect(reached.size, s.id).toBe(s.nodes.length);
      let path = validPath(s, undefined);
      for (let i = 0; i < 12 && current(s, path).choices.length; i++) path = choose(s, path, current(s, path).choices.length - 1);
      expect(current(s, path).choices, s.id).toHaveLength(0);
    }
  });
});

describe('food', () => {
  it('searches names, local names, groups and nutrients', () => {
    expect(searchFoods('parippu').map((f) => f.id)).toEqual(['dhal']);
    expect(searchFoods('omega').map((f) => f.id)).toEqual(['mackerel', 'sardines']);
    expect(searchFoods('zzz')).toEqual([]);
    expect(searchFoods('  ')).toHaveLength(FOODS.length);
    expect(searchFoods('', 'fruit').every((f) => f.group === 'fruit')).toBe(true);
  });
  it('gives each nutrient its own road, with every step sourced and limited', () => {
    expect(PATHWAY_LIST.map((p) => p.nutrient)).toEqual(NUTRIENT_IDS);
    expect(new Set(PATHWAY_LIST.map((p) => p.stages.length)).size).toBeGreaterThan(1);
    const known = new Set(LIFE_CLAIMS.map((c) => c.id));
    const ids = PATHWAY_LIST.flatMap((p) => p.stages.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PATHWAY_LIST) {
      expect(p.limitations.length).toBeGreaterThan(0);
      for (const s of p.stages) {
        expect(s.nutrient, s.id).toBe(p.nutrient);
        expect(s.id.startsWith(`${p.nutrient}.`)).toBe(true);
        expect(s.limit.length, s.id).toBeGreaterThan(0);
        expect(s.claims.length, s.id).toBeGreaterThan(0);
        for (const id of [...s.claims, ...(s.branch?.claims ?? [])]) expect(known, s.id).toContain(id);
      }
    }
  });

  it('never pairs a step with a picture of something else', () => {
    for (const p of PATHWAY_LIST) {
      for (const s of p.stages) {
        expect(DRAWN_AT[s.picture.draw], s.id).toContain(s.place);
        const words = describePicture(s.picture);
        expect(words.label && words.caption, s.id).toBeTruthy();
      }
      // Eating shows food, not digestion.
      expect(p.stages[0].picture.draw).toBe('meal');
      // Only roads followed into the brain have steps there.
      const atBrain = p.stages.filter((s) => s.place === 'barrier' || s.place === 'brain-cell');
      expect(atBrain.length > 0, p.nutrient).toBe(p.ends === 'brain');
    }
  });

  it('draws enzymes cutting only what human enzymes cut', () => {
    const cuts = PATHWAY_LIST.filter((p) => p.stages.some((s) => s.picture.draw === 'cut')).map((p) => p.nutrient);
    expect(cuts).toEqual(['carbohydrate', 'protein', 'fat', 'omega3']);
  });

  it('keeps fibre in the gut: uncut, fermented, never absorbed or sent to the brain', () => {
    const fibre = PATHWAYS.fibre;
    expect(fibre.ends).toBe('gut');
    expect(fibre.stages.map((s) => s.picture.draw)).toEqual(['meal', 'intact', 'ferment']);
    expect(fibre.stages.map((s) => s.place)).toEqual(['table', 'gut-upper', 'large-intestine']);
    expect(describePicture({ draw: 'intact' }).caption).toMatch(/do not break/);
  });

  it('sends fats by way of lymph, and water-soluble nutrients by the blood', () => {
    const into = (n: NutrientId) => PATHWAYS[n].stages.flatMap((s) => (s.picture.draw === 'absorb' ? [s.picture.into] : []));
    expect(into('fat')).toEqual(['lymph']);
    expect(into('omega3')).toEqual(['lymph']);
    for (const n of ['carbohydrate', 'protein', 'vitamins', 'minerals'] as const) expect(into(n)).toEqual(['blood']);
  });
  it('describes a meal by variety and never by score', () => {
    const meal = mealSummary(['red-rice', 'dhal', 'gotukola', 'gotukola', 'unknown']);
    expect(meal.foods).toHaveLength(3);
    expect(meal.groups).toEqual(['grains', 'protein', 'vegetables']);
    expect(Object.keys(meal).sort()).toEqual(['foods', 'groups', 'nutrients']);
    expect(mealSummary([]).groups).toEqual([]);
    expect(Object.keys(FOOD_GROUPS)).toHaveLength(6);
  });
});

describe('sleep', () => {
  it('has an example night in line with published patterns', () => {
    expect(NIGHT_LENGTH).toBeGreaterThan(420);
    const minutes = (stage: string, from: number, to: number) => NIGHT.filter((s) => s.stage === stage).reduce((n, s) => n + Math.max(0, Math.min(s.end, to) - Math.max(s.start, from)), 0);
    const half = NIGHT_LENGTH / 2;
    expect(minutes('n3', 0, half)).toBeGreaterThan(minutes('n3', half, NIGHT_LENGTH));
    expect(minutes('rem', half, NIGHT_LENGTH)).toBeGreaterThan(minutes('rem', 0, half));
    const cycles = NIGHT.filter((s) => s.stage === 'rem').length;
    expect(cycles).toBeGreaterThanOrEqual(4);
    expect(cycles).toBeLessThanOrEqual(6);
    expect(stageAt(-5)).toBe('wake');
    expect(stageAt(99999)).toBe('wake');
    for (const s of Object.keys(STAGES)) expect(schematicWave(s as 'wake')).toMatch(/^M0\.0 /);
  });
  it('counts across midnight', () => {
    expect(opportunity(23 * 60, 7 * 60)).toBe(480);
    expect(opportunity(60, 60)).toBe(0);
    expect(clockGap(23 * 60, 60)).toBe(120);
    expect(describeSleep({ bed: 1380, wake: 420, freeBed: 60, freeWake: 540 })).toEqual({ usual: 480, free: 480, week: 3360, bedShift: 120, wakeShift: 120 });
  });
  it('reads clock times strictly', () => {
    expect(parseClock('07:05')).toBe(425);
    for (const bad of ['', '7:05', '24:00', '12:60', undefined]) expect(parseClock(bad)).toBeNull();
    expect(clockText(1440 + 65)).toBe('01:05');
  });
  it('covers the whole clock', () => {
    for (let m = 0; m < 1440; m += 5) expect(clockPart(m), String(m)).toBeTruthy();
  });
});

describe('24-hour day', () => {
  const item = (id: string, kind: day.Kind, start: number, duration: number): day.RoutineActivity => ({ id, kind, start, duration });
  it('ships valid example days with unallocated time showing', () => {
    for (const d of day.DAYS) {
      expect(day.validDay(d.list), d.id).toBe(true);
      const t = day.totals(d.list);
      expect(t.allocated + t.free).toBe(1440);
      expect(t.free, d.id).toBeGreaterThan(0);
    }
  });
  it('starts empty and stays valid', () => {
    expect(day.validDay([])).toBe(true);
    expect(day.totals([])).toMatchObject({ allocated: 0, free: 1440, shared: 0 });
    expect(day.activeAt([], 600)).toEqual([]);
  });
  it('refuses clashes, days over 24 hours and nonsense', () => {
    const list = [item('x', 'work', 540, 120)];
    expect(day.fits(list, item('y', 'sleep', 600, 60))).toBe(false);
    expect(day.fits(list, item('y', 'sleep', 1400, 60))).toBe(false);
    expect(day.fits(list, item('y', 'sleep', -15, 60))).toBe(false);
    expect(day.fits(list, item('y', 'sleep', NaN, 60))).toBe(false);
    expect(day.fits(list, item('y', 'sleep', 0, 0))).toBe(false);
    expect(day.validDay([...list, item('x', 'rest', 0, 30)])).toBe(false);
  });
  it('lets a conversation share a meal but counts the minutes once', () => {
    const list = [item('m', 'meal', 720, 45), item('s', 'social', 720, 60)];
    expect(day.validDay(list)).toBe(true);
    expect(day.totals(list)).toMatchObject({ allocated: 60, shared: 45, free: 1380 });
    // A third at the same time is one too many.
    expect(day.fits(list, item('w', 'walk', 730, 15))).toBe(false);
    expect([...day.lanes(list).values()].sort()).toEqual([0, 1]);
  });
  it('moves and resizes to the nearest place that works', () => {
    const list = [item('x', 'work', 540, 120), item('y', 'study', 720, 60)];
    expect(day.moveActivity(list, 'y', 600).find((a) => a.id === 'y')!.start).toBe(660);
    expect(day.moveActivity(list, 'y', 99999).find((a) => a.id === 'y')!.start).toBe(1380);
    expect(day.resizeActivity(list, 'x', 600).find((a) => a.id === 'x')!.duration).toBe(180);
    expect(day.resizeActivity(list, 'x', -20).find((a) => a.id === 'x')!.duration).toBe(15);
    expect(day.resizeActivity(list, 'x', NaN)).toEqual(list);
    expect(day.removeActivity(list, 'x')).toHaveLength(1);
  });
  it('stays valid through any run of edits', () => {
    let list = day.DAYS[0].list;
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 400; i++) {
      const id = list[rnd(Math.max(1, list.length))]?.id ?? '';
      const what = rnd(4);
      if (what === 0) list = day.addActivity(list, day.KIND_IDS[rnd(day.KIND_IDS.length)], rnd(1440))?.list ?? list;
      else if (what === 1) list = day.moveActivity(list, id, rnd(1600) - 80);
      else if (what === 2) list = day.resizeActivity(list, id, rnd(700));
      else list = day.removeActivity(list, id);
      expect(day.validDay(list)).toBe(true);
      expect(day.totals(list).allocated).toBeLessThanOrEqual(1440);
    }
  });
  it('says so when there is no room left', () => {
    expect(day.addActivity([item('x', 'sleep', 0, 1440)], 'work', 600)).toBeNull();
  });
  it('cuts scrolling and leaves the freed time unallocated', () => {
    const list = day.DAYS[0].list;
    const less = day.limitScrolling(list, 30);
    expect(day.totals(less).scrolling).toBe(30);
    expect(day.totals(less).free - day.totals(list).free).toBe(60);
    expect(day.limitScrolling(list, 9999)).toEqual(day.sorted(list));
    expect(day.totals(day.limitScrolling(list, 0)).scrolling).toBe(0);
    expect(fit(60, reassign(60, {}, 'Movement', 45)).unallocated).toBe(15);
  });
  it('tells each activity in order and stays inside it', () => {
    const s = item('x', 'sleep', 0, 90);
    expect([0, 30, 60, 89, 90].map((m) => day.beatAt(s, m).index)).toEqual([0, 1, 2, 2, 2]);
  });
  it('is dark at midnight and light at noon', () => {
    expect([day.nightness(0), day.nightness(720), day.nightness(1439)]).toEqual([1, 0, 1]);
  });
  it('has the same day zero for both routines', () => expect(duration(0 * day.totals(day.DAYS[0].list).movement)).toBe('0 min'));
});

describe('improvement plan', () => {
  const made = plan.createPlan('move', ['walk', 'enjoy', 'walk', 'nope'], 7, '2026-03-28', ' I sit a lot ')!;
  it('is made from chosen activities only', () => {
    expect(made.items.map((i) => i.id)).toEqual(['walk', 'enjoy']);
    expect(made.baseline).toBe('I sit a lot');
    expect(plan.createPlan('move', [], 7, '2026-03-28')).toBeNull();
    expect(plan.createPlan('move', ['walk'], 7, 'soon')).toBeNull();
    for (const o of plan.OBJECTIVES) expect(o.suggested.map(strategyById).length).toBeGreaterThan(2);
  });
  it('keeps the length sensible', () => expect([0, 7.4, 1000, NaN].map(plan.cleanDays)).toEqual([1, 7, 90, 7]));
  it('counts calendar days across a clock change', () => {
    expect(plan.planDates(made)).toHaveLength(7);
    expect(plan.planDates(made).at(-1)).toBe('2026-04-03');
    expect(plan.dayNumber(made, '2026-03-28')).toBe(1);
    expect(plan.toDay('2026-02-30')).toBeNull();
  });
  it('records done, changed and skipped without punishing a gap', () => {
    let p = plan.markItem(made, '2026-03-28', 'walk', 'done');
    p = plan.markItem(p, '2026-03-30', 'walk', 'skipped');
    p = plan.markItem(p, '2026-04-30', 'walk', 'done');
    p = plan.markItem(p, '2026-03-30', 'ghost', 'done');
    expect(plan.planCounts(p)).toEqual({ done: 1, changed: 0, skipped: 1, daysRecorded: 2, days: 7 });
    expect(plan.planCounts(plan.markItem(p, '2026-03-28', 'walk', null)).daysRecorded).toBe(1);
  });
  it('can be changed at any time', () => {
    expect(plan.editItem(made, 'walk', { title: 'Walk the dog', instruction: 'Round the park' }).items[0].title).toBe('Walk the dog');
    expect(plan.editItem(made, 'walk', { title: '  ', instruction: '' })).toBe(made);
    expect(plan.addItem(made, { title: 'Garden', instruction: '' }).items.at(-1)!.id).toBe('own-1');
    expect(plan.addItem(made, 'walk')).toBe(made);
    expect(plan.removeItem(plan.removeItem(made, 'walk'), 'enjoy').items).toHaveLength(1);
    expect(plan.reflect(plan.reflect(made, '2026-03-28', 'ok'), '2026-03-28', 'better').reflections).toEqual([{ date: '2026-03-28', text: 'better' }]);
  });
});

describe('records', () => {
  it('keeps missing days missing', () => {
    const rows = daily([{ date: '2026-03-01', moveMinutes: 30 }, { date: '2026-03-03', moveMinutes: 0 }], (d) => d.moveMinutes, '2026-03-04', 4);
    expect(rows.map((r) => r.value)).toEqual([30, null, 0, null]);
    expect(recorded(rows)).toEqual({ days: 2, total: 30 });
    expect(recorded(daily([], (d) => d.moveMinutes, today(), 7))).toEqual({ days: 0, total: 0 });
  });
  it('takes only possible numbers', () => {
    const minutes = RECORD_FIELDS.find((f) => f.key === 'moveMinutes')!;
    expect(['30', '', ' ', '-1', '1441', 'abc', '0'].map((t) => readNumber(minutes, t))).toEqual([30, undefined, undefined, undefined, undefined, undefined, 0]);
  });
  it('works out sleep time only from two real times', () => {
    expect(sleepHours({ date: 'x', bedtime: '22:30', wakeTime: '06:30' })).toBe(8);
    expect(sleepHours({ date: 'x', bedtime: '22:30' })).toBeUndefined();
    expect(sleepHours({ date: 'x', bedtime: '22:30', wakeTime: '22:30' })).toBeUndefined();
  });
  it('merges a day and exports everything with its source', () => {
    const days = upsertDay([{ date: '2026-03-01', moveMinutes: 30 }], { date: '2026-03-01', breaks: 2 });
    expect(days).toEqual([{ date: '2026-03-01', moveMinutes: 30, breaks: 2 }]);
    const out = exportAll(days, [], null, 'now');
    expect(JSON.parse(JSON.stringify(out))).toMatchObject({ days, experiments: [], plan: null });
  });
});

describe('saving on this device', () => {
  const box = new Map<string, string>();
  beforeEach(() => {
    box.clear();
    vi.resetModules();
    vi.stubGlobal('window', { localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) } });
  });
  it('saves, stops saving and erases when switched off, and starts again', async () => {
    const { setSaving, savingOff } = await import('../device-storage');
    const { useJournal } = await import('../journal');
    useJournal.getState().saveDay({ date: '2026-03-01', breaks: 1 });
    expect(box.get('neuro.journal.v1')).toContain('2026-03-01');
    setSaving(false);
    expect([savingOff(), box.has('neuro.journal.v1')]).toEqual([true, false]);
    useJournal.getState().saveDay({ date: '2026-03-02', breaks: 1 });
    expect(box.has('neuro.journal.v1')).toBe(false);
    setSaving(true);
    useJournal.getState().removeDay('2026-03-01');
    expect(box.get('neuro.journal.v1')).toContain('2026-03-02');
    useJournal.getState().clear();
    expect(useJournal.getState().days).toEqual([]);
  });
  it('drops a saved day that could not exist', async () => {
    box.set('neuro.lifestyle.v1', JSON.stringify({ state: { dayId: 'mars', custom: [{ id: 'x', kind: 'work', start: 1400, duration: 300 }], plan: { items: 'no' } }, version: 0 }));
    const { useLife } = await import('./store');
    expect(useLife.getState()).toMatchObject({ dayId: 'student', custom: [], plan: null });
  });
});

describe('pictures', () => {
  it('has an icon for every name the content uses', () => {
    const names = [...TOPICS.map((t) => t.icon), ...FOODS.map((f) => f.icon), ...Object.values(day.KINDS).map((k) => k.icon), ...plan.OBJECTIVES.map((o) => o.icon), ...Object.values(CATEGORY_ICON)];
    expect(names.filter((n) => !hasIcon(n))).toEqual([]);
  });
  it('draws every food in the meal builder', () => {
    expect(FOODS.filter((f) => !hasFoodArt(f.id)).map((f) => f.id)).toEqual([]);
  });
});

describe('applied migrations', () => {
  it('keep the exact bytes Amplify recorded, whatever git does with line endings', () => {
    const file = readFileSync('migrations/20261223074459_learning_progress_and_saved_comparisons.sql');
    expect(createHash('sha256').update(file).digest('hex')).toBe('7c9ea1aafe0df585ad60f00198c7ad16058137444bce422850fcf5af83bef5ac');
  });
});

describe('comparing two routines', () => {
  const student = day.dayTemplate('student')!.list;
  const thirty = day.limitScrolling(student, 30);

  it('adds up 90 against 30 minutes of scrolling as 21 hours against 7 over 14 days', () => {
    const [a, b] = [day.totals(student).scrolling, day.totals(thirty).scrolling];
    expect([a, b]).toEqual([90, 30]);
    expect([(a * 14) / 60, (b * 14) / 60]).toEqual([21, 7]);
    expect(day.difference('Scrolling', a, b, 14)).toBe('14 fewer hours of scrolling over 14 days.');
    expect(day.difference('Scrolling', a, b, 0)).toBe('Day zero: nothing has added up yet.');
    expect(day.difference('Scrolling', a, b, 1)).toBe('1 fewer hour of scrolling over 1 day.');
    expect(day.difference('Scrolling', a, a, 30)).toBe('The same scrolling over 30 days.');
  });

  it('places freed time only where scrolling was, and keeps the day valid', () => {
    const { list, unplaced } = day.redistribute(student, thirty, { Movement: 45, Reading: 15 });
    expect(unplaced).toBe(0);
    expect(day.validDay(list)).toBe(true);
    const [before, after] = [day.totals(thirty), day.totals(list)];
    expect(after.movement - before.movement).toBe(45);
    expect(after.scrolling).toBe(30);
    expect(before.free - after.free).toBe(60);
  });

  it('cannot hand out more time than was freed', () => {
    const { list, unplaced } = day.redistribute(student, thirty, { Movement: 120 });
    expect(unplaced).toBe(60);
    expect(day.validDay(list)).toBe(true);
    expect(day.redistribute(student, student, { Rest: 30 }).unplaced).toBe(30);
  });
});
