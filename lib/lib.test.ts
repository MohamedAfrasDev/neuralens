import { PARTS, SOURCES, labelOf } from './part-info';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resolveAppearance, DEFAULT_STATE } from '../engine/state';
import { describeRegion } from '../engine/regions';
import { STRUCTURES } from './anatomy';
import { GUIDES } from './experiment-guides';
import { sequence, stroopTrials } from './experiments';
import { CLAIMS, STUDIES } from './claims';
import { SCENARIOS } from './scenarios';
import { change, COMPARISONS, blockMinutes, defaults, duration } from './compare';
import { choose, headline, measures, nodeAt, nodeById, pathMinutes, rewind, segments, tally, validPath } from './graph';
import { AREAS, chapters, LINKS, plainStep, STEPS } from './plain';
import { fit, reassign } from './routine';
import { framing, freeArea, placeLabels, type Box } from './layout';
import { ANCHORS, RELATIONS } from './relations';
import { parseRoute, formatRoute } from './route';
import { DAY, room, routine } from './routine';
import { upsertDay } from './journal';
import { MAX_MS, MIN_MS, analyseFocus, analyseStroop, analyseSwitching, judgeFocus, judgeStroop, focusPlan, iqr, judgeSwitching, mixedRules, seeded, stroopPlan, switchPlan, validity, type Block, type Record_ } from './trials';

const manifest = JSON.parse(readFileSync('public/assets/brain-regions.json', 'utf8'));
const meshIds = new Set<string>(manifest.meshes.map((m: { id: string }) => m.id));

describe('content', () => {
  it('only names meshes that exist', () => {
    for (const s of STRUCTURES) for (const id of s.ids) expect(meshIds, `${s.id}: ${id}`).toContain(id);
  });
  it('covers every region except the unlabelled surface', () => {
    const covered = new Set(STRUCTURES.flatMap((s) => s.ids));
    expect([...meshIds].filter((id) => !covered.has(id) && !/unknown|ventraldc/.test(id))).toEqual([]);
  });
  it('gives every study a DOI or a guidance page and states its design, population and limits', () => {
    for (const [id, st] of Object.entries(STUDIES)) {
      if (st.url) expect(st.url, id).toMatch(/^https:\/\//);
      else expect(st.doi, id).toMatch(/^10\./);
      for (const field of [st.design, st.population, st.findings, st.limitations]) expect(field.length, id).toBeGreaterThan(5);
    }
  });
});

describe('scenario graphs', () => {
  const structures = new Set(STRUCTURES.map((x) => x.id));
  const claims = new Set(CLAIMS.map((c) => c.id));

  it.each(SCENARIOS)('$id: every choice, structure, relationship and claim exists', (sc) => {
    const ids = new Set(sc.nodes.map((n) => n.id));
    expect(ids.size).toBe(sc.nodes.length);
    expect(ids).toContain(sc.start);
    for (const n of sc.nodes) {
      for (const c of n.choices) {
        expect(ids, `${n.id} → ${c.to}`).toContain(c.to);
        if (c.claim) expect(claims).toContain(c.claim);
      }
      for (const id of [...n.primary, ...n.supporting]) expect(structures, `${n.id}: ${id}`).toContain(id);
      for (const id of n.relations) expect(RELATIONS[id], `${n.id}: ${id}`).toBeDefined();
      for (const id of n.claims) expect(claims, `${n.id}: ${id}`).toContain(id);
      expect(n.minutes).toBeGreaterThan(0);
    }
    for (const s of sc.strategies) expect(claims).toContain(s.claim);
    expect(COMPARISONS[sc.id]).toBeDefined();
  });

  it.each(SCENARIOS)('$id: every node can be reached and the path can end', (sc) => {
    const seen = new Set([sc.start]);
    for (const id of seen) for (const c of nodeById(sc, id).choices) seen.add(c.to);
    expect([...seen].sort()).toEqual(sc.nodes.map((n) => n.id).sort());
    expect(sc.nodes.some((n) => n.choices.length === 0)).toBe(true);
    expect(sc.nodes.some((n) => n.choices.length > 1)).toBe(true);
  });

  it.each(SCENARIOS)('$id: both example patterns are real paths to an end', (sc) => {
    for (const side of ['a', 'b'] as const) {
      const { path } = sc.patterns[side];
      expect(validPath(sc, path)).toEqual(path);
      expect(nodeById(sc, path[path.length - 1]).choices).toEqual([]);
    }
  });

  const doom = SCENARIOS[0];
  it('branches, rewinds and restarts', () => {
    let path = [doom.start];
    path = choose(doom, path, 0);
    expect(path).toHaveLength(2);
    expect(choose(doom, path, 99)).toEqual(path);
    expect(rewind(path, 0)).toEqual([doom.start]);
    expect(rewind(path, -5)).toEqual([doom.start]);
    expect(validPath(doom, ['nonsense'])).toEqual([doom.start]);
    expect(validPath(doom, [doom.start, doom.start])).toEqual([doom.start]);
  });

  it('walks a session clock and allocates all of its time', () => {
    const { path } = doom.patterns.a;
    const total = pathMinutes(doom, path);
    const first = nodeById(doom, path[0]).minutes;
    expect(nodeAt(doom, path, 0).node.id).toBe(path[0]);
    expect(nodeAt(doom, path, first).node.id).toBe(path[1]);
    expect(nodeAt(doom, path, total + 1).over).toBe(true);
    const sum = (at: number) => Object.values(tally(doom, path, at).time).reduce((n, m) => n + m!, 0);
    expect(sum(total)).toBe(total);
    expect(sum(7)).toBe(7);
    expect(tally(doom, path, 0).switches).toBe(0);
    expect(tally(doom, path, total)).toEqual(tally(doom, path));
  });
});

describe('relationships', () => {
  it('anchors every relationship to a mesh on both sides, and cites it', () => {
    const claims = new Set(CLAIMS.map((c) => c.id));
    for (const [id, r] of Object.entries(RELATIONS)) {
      expect(claims, id).toContain(r.claim);
      for (const end of [r.from, r.to]) {
        const { parcel } = ANCHORS[end];
        const found = [`dk_lh_${parcel}`, `sub_left_${parcel}`, `sub_${parcel}`, parcel].filter((m) => meshIds.has(m));
        expect(found.length, `${id}: ${parcel}`).toBeGreaterThan(0);
      }
    }
  });
});

describe('comparisons', () => {
  const metric = (id: string, side: 'a' | 'b', day: number, label: string) =>
    COMPARISONS[id].metrics(defaults(id)[side], day).find((m) => m.label === label)?.value;

  it('adds up scrolling time over days', () => {
    expect(metric('doomscrolling', 'a', 14, 'Scrolling time')).toBe('42 h');
    expect(metric('doomscrolling', 'b', 14, 'Scrolling time')).toBe('7 h');
    const { a, b } = defaults('doomscrolling');
    expect(COMPARISONS.doomscrolling.difference(a, b, 14)).toBe('35 h less scrolling in B');
    expect(COMPARISONS.doomscrolling.difference(a, b, 0)).toBe('0 min less scrolling in B');
  });
  it('spreads planned switches evenly and shows a measured cost only when given', () => {
    expect(blockMinutes(120, 3)).toBe(30);
    expect(metric('switching', 'b', 10, 'Planned switches so far')).toBe('30');
    const { a } = defaults('switching');
    expect(COMPARISONS.switching.metrics(a, 10)).toHaveLength(3);
    expect(COMPARISONS.switching.metrics({ ...a, measured: 200 }, 10)[3].value).toBe('30.0 s');
  });
  it('counts sleep nights without predicting anything', () => {
    expect(metric('sleep', 'a', 14, 'Nights under 7 h')).toBe('14');
    expect(metric('sleep', 'b', 14, 'Total time in bed')).toBe('112 h');
    expect(duration(90)).toBe('1 h 30 min');
  });
  it('never lets a day exceed 24 hours or go negative', () => {
    let values = defaults('doomscrolling').a;
    values = change('doomscrolling', values, 'scroll', 5000);
    const day = (v: typeof values) => COMPARISONS.doomscrolling.day!.minutes(v);
    expect(routine(day(values)).reduce((n, s) => n + s.minutes, 0)).toBe(DAY);
    expect(values.scroll).toBe(DAY - 420 - 240 - 300);
    expect(change('doomscrolling', values, 'scroll', -10).scroll).toBe(0);
    expect(change('doomscrolling', values, 'scroll', Number.NaN).scroll).toBe(values.scroll);
    const sleep = change('sleep', defaults('sleep').b, 'study', 960);
    expect(sleep.study).toBeLessThanOrEqual(room([8 * 60, 60, 240]));
  });
  it('leaves time freed from scrolling unallocated', () => {
    const free = (side: 'a' | 'b') => routine(COMPARISONS.doomscrolling.day!.minutes(defaults('doomscrolling')[side])).find((s) => s.id === 'free')!.minutes;
    expect(free('b') - free('a')).toBe(150);
  });
  it('shows a study only at the day it measured, under its conditions', () => {
    const { a, b } = defaults('sleep');
    for (const e of COMPARISONS.sleep.endpoints) expect(e.applies!(a, b), e.claim).toBe(true);
    expect(COMPARISONS.sleep.endpoints.some((e) => e.applies!({ ...a, hours: 8 }, b))).toBe(false);
  });
});

describe('links', () => {
  it('reads back what it writes and refuses anything else', () => {
    const route = { module: 'scenarios' as const, scenarioId: 'sleep', mode: 'compare' as const };
    expect(parseRoute(formatRoute(route))).toEqual(route);
    expect(parseRoute('#/experiments/switching')).toEqual({ module: 'experiments', experimentId: 'switching' });
    expect(parseRoute('#/scenarios/nope/nope')).toEqual({ module: 'scenarios' });
    expect(parseRoute('#/admin')).toBeNull();
    expect(parseRoute('')).toBeNull();
  });
});

describe('highlighting', () => {
  it('keeps highlighted cortex solid and shows hidden deep structures', () => {
    const s = { ...DEFAULT_STATE, cortexOpacity: 0.1, showSubcortical: false, highlightIds: ['dk_lh_insula', 'sub_left_amygdala'] };
    expect(resolveAppearance(describeRegion('dk_lh_insula'), s).opacity).toBe(1);
    expect(resolveAppearance(describeRegion('sub_left_amygdala'), s).visible).toBe(true);
  });
});

describe('experiments', () => {
  it('explains every marked area with real meshes and a source', () => {
    for (const region of GUIDES.flatMap((g) => g.regions)) {
      expect(region.ids.filter((id) => !meshIds.has(id)), region.name).toEqual([]);
      expect(region.source.doi, region.name).toMatch(/^10\./);
    }
  });
  it('balances Stroop trials', () => {
    const trials = stroopTrials(20);
    expect(trials.filter((t) => t.word === t.ink)).toHaveLength(10);
  });
  it('never repeats a cell back to back', () => {
    const s = sequence(30, 9);
    expect(s.every((v, i) => v !== s[i - 1])).toBe(true);
  });
  it('reports the colour-word difference from correct trials', () => {
    const [practice, main] = stroopPlan(seeded(4));
    expect([practice.trials.length, main.trials.length]).toEqual([4, 24]);
    expect(main.trials.filter((x) => x.matching)).toHaveLength(12);
    const records: Record_[] = main.trials.map((trial) => ({ block: 'colour', practice: false, trial, ms: trial.matching ? 500 : 650, correct: true, invalid: null }));
    expect(analyseStroop(records).interference).toBe(150);
  });
  it('gives the middle half of the values', () => {
    expect(iqr([1, 2, 3, 4, 5])).toBe(2);
    expect(iqr([1, 2, 3])).toBeNull();
  });
});

describe('part information', () => {
  it('covers every mesh in the model, with at least one source each', () => {
    const file = JSON.parse(readFileSync('public/assets/isolation/manifest.json', 'utf8'));
    for (const id of Object.keys(file.regions)) {
      const info = PARTS[labelOf(id)];
      expect(info, id).toBeDefined();
      expect(info.sources.length, id).toBeGreaterThan(0);
      for (const key of info.sources) expect(SOURCES[key].doi, `${id} ${key}`).toMatch(/^10\./);
    }
  });
});

describe('switching experiment', () => {
  it('has equal switch and repeat transitions in mixed blocks', () => {
    const rules = mixedRules(48, seeded(3));
    const switches = rules.slice(1).filter((r, i) => r !== rules[i]).length;
    expect([rules.length, switches]).toEqual([49, 24]);
  });
  it('scores by the active rule, never shows five and balances sides', () => {
    for (const block of switchPlan('full', seeded(11))) {
      for (const [i, trial] of block.trials.entries()) {
        const digit = Number(trial.stimulus);
        expect('12346789').toContain(trial.stimulus);
        expect(trial.answer).toBe((trial.task === 'parity' ? digit % 2 === 1 : digit < 5) ? 0 : 1);
        expect(trial.stimulus).not.toBe(block.trials[i - 1]?.stimulus);
      }
      for (const task of ['parity', 'size'] as const) {
        const own = block.trials.filter((x) => x.task === task);
        expect(Math.abs(own.filter((x) => x.answer === 0).length * 2 - own.length)).toBeLessThanOrEqual(1);
      }
    }
  });
  it('reproduces a run from its order number', () => {
    expect(switchPlan('short', seeded(42))).toEqual(switchPlan('short', seeded(42)));
    expect(switchPlan('short', seeded(42))).not.toEqual(switchPlan('short', seeded(43)));
  });
  it('has the trial counts the buttons state', () => {
    const count = (length: 'short' | 'full') => switchPlan(length, seeded(2)).reduce((n, b) => n + b.trials.length, 0);
    expect([count('short'), count('full')]).toEqual([78, 138]);
  });
  it('surrounds the mixed block with single-rule blocks in mirrored order', () => {
    const main = switchPlan('short', seeded(5)).filter((b) => !b.practice).map((b) => b.id);
    expect(main[2]).toBe('mixed');
    expect(main).toEqual([...main].reverse());
  });

  const record = (block: Block['id'], switched: boolean | null, ms: number, extra: Partial<Record_> = {}): Record_ => ({
    block,
    practice: false,
    trial: { task: 'parity', stimulus: '3', answer: 0, switched },
    ms,
    correct: true,
    invalid: null,
    ...extra,
  });

  it('takes medians of valid correct trials, switch minus repeat within the mixed block', () => {
    const a = analyseSwitching([
      record('parity', null, 400),
      record('mixed', null, 9999),
      record('mixed', false, 500),
      record('mixed', false, 700),
      record('mixed', true, 800),
      record('mixed', true, 100, { invalid: 'premature' }),
      record('mixed', true, 50, { correct: false }),
      record('mixed', true, 3000, { practice: true }),
    ]);
    expect([a.repeat.median, a.switched.median, a.switchCost, a.mixingCost]).toEqual([600, 800, 200, 200]);
    expect([a.switched.valid, a.switched.errors, a.switched.accuracy]).toEqual([2, 1, 0.5]);
  });
  it('reports a negative cost as it is, and none without data', () => {
    expect(analyseSwitching([record('mixed', false, 700), record('mixed', true, 600)]).switchCost).toBe(-100);
    expect(analyseSwitching([]).switchCost).toBeNull();
  });
  it('rejects impossible and abandoned response times', () => {
    expect([validity(MIN_MS - 1), validity(MIN_MS), validity(MAX_MS + 1)]).toEqual(['premature', null, 'slow']);
  });
});

describe('focus experiment', () => {
  it('uses matched blocks and interrupts only one', () => {
    const [practice, ...main] = focusPlan(seeded(7));
    expect(practice.practice).toBe(true);
    for (const block of main) {
      expect(block.trials).toHaveLength(20);
      expect(block.trials.filter((t) => t.answer === 0)).toHaveLength(10);
      for (const t of block.trials) expect(t.stimulus.split(' ').includes(t.target!)).toBe(t.answer === 0);
      expect(block.trials.filter((t) => t.interrupt)).toHaveLength(block.id === 'interrupted' ? 3 : 0);
    }
  });
  it('compares the trial after an interruption with the others', () => {
    const trial = { task: 'search' as const, stimulus: '', answer: 0 as const, switched: null };
    const base = { block: 'interrupted' as const, practice: false, correct: true, invalid: null };
    const a = analyseFocus([
      { ...base, trial, ms: 600 },
      { ...base, trial: { ...trial, interrupt: { a: 1, b: 2 } }, ms: 900 },
    ]);
    expect([a.resumeCost, a.interruptedTotal]).toEqual([300, 1500]);
  });
});

describe('journal', () => {
  it('merges entries for the same day and keeps dates in order', () => {
    const days = upsertDay([{ date: '2026-01-02', sleepHours: 7 }], { date: '2026-01-02', focus: 4, sleepHours: undefined });
    expect(upsertDay(days, { date: '2026-01-01' })).toEqual([{ date: '2026-01-01' }, { date: '2026-01-02', sleepHours: 7, focus: 4 }]);
  });
});

describe('session comparison', () => {
  const doom = SCENARIOS[0];
  const paths = { a: doom.patterns.a.path, b: doom.patterns.b.path };

  it('lays each path end to end on one clock', () => {
    for (const path of [paths.a, paths.b]) {
      const s = segments(doom, path);
      expect(s[0].start).toBe(0);
      for (let i = 1; i < s.length; i++) expect(s[i].start).toBe(s[i - 1].end);
      expect(s[s.length - 1].end).toBe(pathMinutes(doom, path));
    }
  });
  it('reports time differences even when task changes match', () => {
    const rows = measures(doom, paths, 30);
    const row = (label: string) => rows.find((r) => r.label === label)!;
    expect(row('Time on the phone').a).toBeGreaterThan(0);
    expect(row('Time on the phone').b).toBe(0);
    expect(headline(rows)).not.toMatch(/Changes of task|No difference/);
    expect(headline(rows.map((r) => ({ ...r, b: r.a })))).toBe('No difference between the two paths yet');
  });
  it('never counts an uninterrupted stretch longer than the time on the task', () => {
    const rows = measures(doom, paths, Infinity);
    const [own, longest] = rows;
    expect(longest.a).toBeLessThanOrEqual(own.a);
    expect(longest.b).toBeLessThanOrEqual(own.b);
  });
});

describe('cumulative series', () => {
  it('matches the verified scrolling totals', () => {
    const { a, b } = defaults('doomscrolling');
    const { value } = COMPARISONS.doomscrolling.series;
    expect([value(a, 14), value(b, 14), value(a, 30), value(b, 30)]).toEqual([42, 7, 90, 15]);
  });
});

describe('demonstration and verdicts', () => {
  const record = (switched: boolean | null, ms: number, correct = true): Record_ => ({
    block: 'mixed',
    practice: false,
    trial: { task: 'parity', stimulus: '3', answer: 0, switched },
    ms,
    correct,
    invalid: null,
  });
  const set = (repeat: number, switched: number, n = 8) => [
    ...Array.from({ length: n }, () => record(false, repeat)),
    ...Array.from({ length: n }, () => record(true, switched)),
  ];

  it('is short, mixed and balanced', () => {
    const plan = switchPlan('demo', seeded(9));
    expect(plan.map((b) => [b.practice, b.trials.length])).toEqual([[true, 4], [false, 13]]);
    const main = plan[1].trials;
    expect(main[0].switched).toBeNull();
    expect([main.filter((t) => t.switched === true).length, main.filter((t) => t.switched === false).length]).toEqual([6, 6]);
  });
  it('reports slower, faster and about the same as they are', () => {
    expect(judgeSwitching(set(500, 600), false).summary).toContain('100 ms slower');
    expect(judgeSwitching(set(600, 500), false).summary).toContain('100 ms faster');
    expect(judgeSwitching(set(500, 510), false).summary).toContain('about the same');
  });
  it('gives no number without enough correct trials, and flags weak data', () => {
    expect(judgeSwitching(set(500, 600, 2), false).difference).toBeNull();
    expect(judgeSwitching([], true).difference).toBeNull();
    const poor = [...set(500, 600), ...Array.from({ length: 8 }, () => record(true, 400, false))];
    expect(judgeSwitching(poor, false).cautions.join()).toContain('Accuracy');
    expect(judgeSwitching(set(500, 600, 3), true).cautions[0]).toContain('far too few');
  });
});

describe('layout', () => {
  const panels = [{ dock: 'right' as const, box: { left: 984, top: 64, right: 1424, bottom: 836 } }];
  const area = freeArea(1440, 852, 64, panels);

  it('keeps the model left of a right-hand panel', () => {
    expect(area).toEqual({ left: 0, top: 64, right: 976, bottom: 852 });
    const f = framing(area, 1440, 852);
    const centre = (0.5 + f.x) * 1440;
    expect(centre + (f.zoom * 852) / 2).toBeLessThanOrEqual(984);
  });
  it('ignores panels that take no room', () => {
    expect(freeArea(800, 600, 56, [{ dock: 'left', box: { left: 0, top: 0, right: 0, bottom: 0 } }]).left).toBe(0);
  });
  it('places labels inside the area without overlap', () => {
    const points = [{ x: 960, y: 400, width: 200 }, { x: 960, y: 402, width: 200 }, { x: 1200, y: 400, width: 100 }];
    const spots = placeLabels(points, area);
    expect(spots[2]).toBeNull();
    const boxes: Box[] = spots.slice(0, 2).map((s, i) => {
      const left = s!.dx > 0 ? s!.x + s!.dx : s!.x + s!.dx - points[i].width;
      return { left, right: left + points[i].width, top: s!.y + s!.dy - 13, bottom: s!.y + s!.dy + 13 };
    });
    for (const b of boxes) expect(b.right).toBeLessThanOrEqual(area.right);
    const [p, q] = boxes;
    expect(p.left < q.right && p.right > q.left && p.top < q.bottom && p.bottom > q.top).toBe(false);
  });
});

describe('plain language', () => {
  it('covers every moment with a short sentence, and every area and link', () => {
    for (const sc of SCENARIOS) {
      expect(Object.keys(STEPS[sc.id]).sort()).toEqual(sc.nodes.map((n) => n.id).sort());
      for (const n of sc.nodes) {
        const step = plainStep(sc.id, n.id);
        expect(step.simple.split(/\s+/).length, `${sc.id}/${n.id}`).toBeLessThanOrEqual(35);
        if (n.choices.length > 1) expect(step.ask, `${sc.id}/${n.id}`).toBeTruthy();
        for (const id of [...n.primary, ...n.supporting]) expect(AREAS[id], id).toBeTruthy();
        for (const id of n.relations) expect(LINKS[id], id).toBeTruthy();
      }
    }
  });
  it('groups repeated steps into one stop without losing any', () => {
    const doom = SCENARIOS[0];
    const path = doom.patterns.a.path;
    const stops = chapters(doom, path);
    expect(stops.find((c) => c.title === 'Scrolling')!.steps).toHaveLength(3);
    expect(stops.flatMap((c) => c.steps)).toEqual(path.map((_, i) => i));
  });
});

describe('over-days arithmetic and reassigned time', () => {
  const { a, b } = defaults('doomscrolling');
  const doom = COMPARISONS.doomscrolling;

  it('starts at nothing and adds one day at a time', () => {
    expect([doom.series.value(a, 0), doom.series.value(a, 1)]).toEqual([0, 3]);
  });
  it('counts 840 against 140 checks over 14 days', () => {
    const checks = (v: typeof a) => doom.metrics(v, 14).find((m) => m.label === 'Notification checks')!.value;
    expect([checks(a), checks(b)]).toEqual(['840', '140']);
    expect(doom.also!(a, b, 14)).toEqual(['700 fewer phone checks in B']);
    expect(doom.difference(a, b, 14)).toBe('35 h less scrolling in B');
  });
  it('never hands out more than the freed time', () => {
    let moved = reassign(150, {}, 'Rest', 120);
    moved = reassign(150, moved, 'Reading', 120);
    expect(moved).toEqual({ Rest: 120, Reading: 30 });
    expect(fit(150, moved).unallocated).toBe(0);
    expect(fit(60, moved).given.reduce((sum, g) => sum + g.minutes, 0)).toBe(60);
    expect(reassign(150, {}, 'Social time', -5)['Social time']).toBe(0);
    expect(fit(150, {}).unallocated).toBe(150);
  });
});

describe('what a short run is allowed to say', () => {
  const run = (plan: ReturnType<typeof stroopPlan>, ms: (i: number) => number, right: (i: number) => boolean = () => true) =>
    plan.filter((b) => !b.practice).flatMap((b) => b.trials.map((trial, i) => ({ block: b.id, practice: false, trial, ms: ms(i), correct: right(i), invalid: null })));
  it('states no colour-word difference from a handful of correct answers, and always cautions', () => {
    const few = run(stroopPlan(seeded(3)), () => 500, (i) => i < 6);
    expect(judgeStroop(few).difference).toBeNull();
    const full = run(stroopPlan(seeded(3)), () => 500);
    expect(judgeStroop(full).summary).toContain('about the same');
    expect(judgeStroop(full).cautions.length).toBeGreaterThan(0);
  });
  it('says how few trials follow an interruption', () => {
    const records = run(focusPlan(seeded(5)), () => 600);
    expect(judgeFocus(records).cautions[0]).toContain('three trials');
  });
});
