'use client';

/**
 * Two routines compared. A session walks two paths through the scenario on one clock; days add up
 * what was entered. The brains are drawn by the engine into the empty slots. Everything is in normal
 * flow inside one scrolling column, so nothing can cover anything else.
 */
import { useCallback, useEffect, useState } from 'react';
import { claimById, STUDIES } from '@/lib/claims';
import { change, COMPARISONS, DAY_MARKS, MAX_DAYS, defaults, duration, type Param, type PatternId, type TimelineView } from '@/lib/compare';
import { structure } from '@/lib/anatomy';
import { headline as differs, measures, nodeAt, pathMinutes, segments, tally, validPath, type Measure } from '@/lib/graph';
import { AREAS, plainStep } from '@/lib/plain';
import { SYSTEMS, type SystemId } from '@/lib/systems';
import { TimePlanner } from './time-planner';
import { fit, routine, DAY, type Segment } from '@/lib/routine';
import { RELATIONS } from '@/lib/relations';
import { SCENARIOS, scenarioById, TASK_LABEL } from '@/lib/scenarios';
import { useLab } from '@/lib/store';
import { CumulativeChart } from './cumulative-chart';
import { SceneCard } from './scene-card';
import { SaveComparison } from './account-panel';
import { Tracks } from './tracks';
import { ClaimNote, ModeTabs, pickScenario } from './scenario-parts';
import { Icon } from './icons';

const SIDES: PatternId[] = ['a', 'b'];
const DOT: Record<PatternId, string> = { a: 'bg-[#b3381a]', b: 'bg-[#0a626e]' };
const SEGMENT: Record<Segment['id'], string> = {
  sleep: 'bg-[#8d97b0]',
  study: 'bg-[#4f7d5c]',
  scroll: 'bg-[#b3381a]',
  other: 'bg-[#b7ac98]',
  free: 'bg-[repeating-linear-gradient(45deg,#f1e6da_0_4px,#fff_4px_8px)]',
};
const card = 'glass pointer-events-auto';

function Field({ param, value, onChange, label }: { param: Param; value: number; onChange: (v: number) => void; label: string }) {
  const readable = param.unit === 'min' ? duration(value) : param.unit === 'h' ? duration(value * 60) : String(value);
  return (
    <div className="text-[13px]">
      <p className="flex justify-between gap-2">
        <span>{param.ask ?? param.label}</span>
        <span className="shrink-0 font-semibold tabular-nums">{readable}</span>
      </p>
      <div className="flex items-center gap-2">
        <input type="range" aria-label={label} aria-valuetext={readable} className="h-11 min-w-0 flex-1" min={param.min} max={param.max} step={param.step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <input
          type="number"
          aria-label={`${label}, typed in ${param.unit === 'min' ? 'minutes' : param.unit === 'h' ? 'hours' : 'numbers'}`}
          className="h-11 w-18 shrink-0 rounded-lg border border-anatomy/25 bg-panel px-2 text-right tabular-nums"
          min={param.min}
          max={param.max}
          step={param.step}
          value={value}
          onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value))}
        />
        <span aria-hidden className="w-7 text-[11.5px] text-mute">
          {param.unit}
        </span>
      </div>
    </div>
  );
}

function DayBar({ segments, label, plan = [] }: { segments: Segment[]; label: string; plan?: { purpose: string; minutes: number }[] }) {
  // Freed time that was given a purpose comes out of what is unallocated.
  const given = plan.filter((g) => g.minutes > 0);
  const taken = given.reduce((sum, g) => sum + g.minutes, 0);
  const free = segments.find((s) => s.id === 'free')!.minutes - taken;
  const shown = segments.map((s) => (s.id === 'free' ? { ...s, minutes: free } : s));
  const [picked, setPicked] = useState<Segment['id'] | null>(null);
  const chosen = shown.find((s) => s.id === picked);
  return (
    <div>
      <div className="flex justify-between text-[11.5px] text-mute">
        <span>{label}</span>
        <span>24 h</span>
      </div>
      <div className="mt-1 flex h-6 overflow-hidden rounded-md border border-anatomy/15" role="group" aria-label={`${label}: a 24-hour day`}>
        {given.map((g) => (
          <span key={g.purpose} title={`${g.purpose}: ${duration(g.minutes)}`} className="truncate bg-[#5a3fa0] text-center text-[10px] leading-6 text-white" style={{ width: `${(g.minutes / DAY) * 100}%` }}>
            {g.minutes >= 90 ? g.purpose : ''}
          </span>
        ))}
        {shown.map(
          (s) =>
            s.minutes > 0 && (
              <button
                key={s.id}
                aria-label={`${s.label}: ${duration(s.minutes)}`}
                aria-pressed={picked === s.id}
                title={`${s.label}: ${duration(s.minutes)}`}
                onClick={() => setPicked(picked === s.id ? null : s.id)}
                className={`truncate text-[10px] ${SEGMENT[s.id]} ${s.id === 'free' ? 'text-mute' : 'text-white'} ${picked === s.id ? 'outline-2 -outline-offset-2 outline-anatomy' : ''}`}
                style={{ width: `${(s.minutes / DAY) * 100}%` }}
              >
                {s.minutes >= 150 ? s.label : ''}
              </button>
            ),
        )}
      </div>
      <p className="mt-1 text-[11.5px]" aria-live="polite">
        {chosen ? `${chosen.label}: ${duration(chosen.minutes)} of the day` : `${given.map((g) => `${g.purpose} ${duration(g.minutes)} · `).join('')}${duration(free)} unallocated`}
      </p>
    </div>
  );
}

export function CompareView() {
  const { scenarioId, timeline, values, set, lab, inspectId, regions, ownPatterns, science, system, moved, visual } = useLab();
  // Whether each path ends when its work does, or both are given the same clock time.
  const [basis, setBasis] = useState<'task' | 'time'>('task');
  const scenario = scenarioById(scenarioId);
  const comparison = COMPARISONS[scenarioId];
  const own = values[scenarioId] ?? defaults(scenarioId);
  const session = timeline.view === 'session';
  const paths = Object.fromEntries(SIDES.map((s) => [s, validPath(scenario, ownPatterns[scenarioId]?.[s] ?? scenario.patterns[s].path)])) as Record<PatternId, string[]>;
  const max = session ? Math.max(...SIDES.map((s) => pathMinutes(scenario, paths[s]))) : MAX_DAYS;
  const position = Math.min(timeline.position, max);
  const step = session ? Math.max(1, Math.round(max / 80)) : 1;
  // Every minute at which something changes in either path.
  const events = session ? [...new Set([0, max, ...SIDES.flatMap((s) => segments(scenario, paths[s]).map((e) => e.start))])].sort((x, y) => x - y) : [];
  const before = () => (session ? [...events].reverse().find((e) => e < position) ?? 0 : Math.max(0, position - 1));
  const after = () => (session ? events.find((e) => e > position) ?? max : Math.min(max, position + 1));
  const move = useCallback((patch: Partial<typeof timeline>) => set({ timeline: { ...useLab.getState().timeline, ...patch } }), [set]);

  useEffect(() => {
    if (!timeline.playing) return;
    if (position >= max) return move({ playing: false });
    const timer = setTimeout(() => move({ position: Math.min(max, position + step) }), 600 / timeline.speed);
    return () => clearTimeout(timer);
  }, [timeline.playing, timeline.speed, position, max, step, move]);
  useEffect(() => () => move({ playing: false }), [move]);

  const slot = useCallback(
    (side: PatternId, node: HTMLDivElement) => {
      set({ slots: { ...useLab.getState().slots, [side]: node } });
      return () => set({ slots: { ...useLab.getState().slots, [side]: undefined } });
    },
    [set],
  );
  const slotA = useCallback((node: HTMLDivElement) => slot('a', node), [slot]);
  const slotB = useCallback((node: HTMLDivElement) => slot('b', node), [slot]);

  const edit = (side: PatternId, param: Param, value: number) => {
    const next = { ...own };
    for (const s of param.shared ? SIDES : [side]) next[s] = change(scenarioId, next[s], param.key, value);
    set({ values: { ...values, [scenarioId]: next } });
    move({ playing: false });
  };

  // A chosen path that matches an example keeps the example's name.
  const title = (side: PatternId) => {
    if (!session) return comparison.labels[side];
    const example = SIDES.find((s) => scenario.patterns[s].path.join() === paths[side].join());
    return example ? scenario.patterns[example].label : 'Your path';
  };
  const unit = session ? `${duration(position)} of ${duration(max)}` : `Day ${position} of ${max}`;
  const lengths = Object.fromEntries(SIDES.map((s) => [s, pathMinutes(scenario, paths[s])])) as Record<PatternId, number>;
  const statistics = (through: number): Measure[] => {
    if (!session) return [];
    const list = measures(scenario, paths, through);
    const spent = (side: PatternId) => Math.min(through, lengths[side]);
    if (basis === 'task') list.push({ label: 'Total time', unit: 'min', a: spent('a'), b: spent('b') });
    else list.push({ label: 'Unallocated', unit: 'min', a: through - spent('a'), b: through - spent('b') });
    return list;
  };
  const whole = statistics(max);
  const soFar = statistics(position);
  const headline = session ? differs(measures(scenario, paths, max)) : comparison.difference(own.a, own.b, position);
  // Only time that really is free in B's day can be planned.
  const spare = comparison.day ? routine(comparison.day.minutes(own.b)).find((s) => s.id === 'free')!.minutes : 0;
  const freed = comparison.day?.keys.includes('scroll') ? Math.min(spare, Math.max(0, own.a.scroll - own.b.scroll)) : 0;
  const amount = (r: Measure, value: number) => (r.unit === 'min' ? duration(value) : String(value));
  const endpoints = comparison.endpoints.filter((e) => !e.applies || e.applies(own.a, own.b));

  const nameOfInspected = inspectId && (regions.find((r) => r.id === inspectId)?.name ?? inspectId);

  return (
    <div className={`rv-up absolute inset-0 ${lab ? '' : 'invisible'}`}>
    {/* The brains are drawn on the canvas behind, so the navigation needs its own backing once the page scrolls. */}
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-14 border-b border-anatomy/10 bg-panel/85 backdrop-blur-md" />
    <div className="scroll-thin pointer-events-auto absolute inset-x-0 bottom-0 top-14 overflow-y-auto overflow-x-hidden px-3 pb-6 pt-2">
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <div className={`${card} flex flex-wrap items-center gap-2 p-2`}>
          <div className="min-w-64 max-sm:w-full">
            <ModeTabs />
          </div>
          <select aria-label="Scenario" className="rounded-lg border border-anatomy/15 bg-panel px-2 py-1.5 text-[12.5px]" value={scenarioId} onChange={(e) => pickScenario(e.target.value)}>
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <div className="flex gap-1" role="group" aria-label="Time scale">
            {(['session', 'days'] as TimelineView[]).map((v) => (
              <button key={v} className="chip" aria-pressed={timeline.view === v} onClick={() => move({ view: v, position: v === 'days' ? 14 : 0, playing: false })}>
                {v === 'session' ? 'One session' : 'Over days'}
              </button>
            ))}
          </div>
          <SaveComparison />
          <details className="relative ml-auto text-[12px]">
            <summary className="chip cursor-pointer list-none">Settings <Icon name="chevron" /></summary>
            <div className="glass absolute right-0 z-10 mt-1 w-72 space-y-2 !bg-panel p-3">
              {session && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={timeline.linked} onChange={(e) => move({ linked: e.target.checked })} />
                  Link the two cameras
                </label>
              )}
              {!session && comparison.params.filter((p) => p.shared).map((p) => <Field key={p.key} param={p} label={p.label} value={own.a[p.key]} onChange={(v) => edit('a', p, v)} />)}
              <button
                className="chip w-full"
                onClick={() => {
                  set({ values: { ...values, [scenarioId]: defaults(scenarioId) }, ownPatterns: { ...ownPatterns, [scenarioId]: {} }, inspectId: null });
                  move({ position: session ? 0 : 14, playing: false });
                }}
              >
                Reset to defaults
              </button>
            </div>
          </details>
        </div>

        <div className={`${card} px-3 py-2 text-center`} aria-live="polite">
          <h2 className="text-[14px] text-mute">{session ? 'What changed when you made a different choice?' : 'Small choices add up.'}</h2>
          <p className="font-serif text-[1.75rem] font-light leading-tight">
            {headline}
            {!session && ` over ${position} ${position === 1 ? 'day' : 'days'}`}
          </p>
          <p className="text-[12px] text-mute">
            {session ? 'Over the whole story. Pretend minutes, not measurements.' : 'If you follow these two routines. Simple adding up, not a prediction about you.'}
          </p>
          {!session && comparison.also && <p className="text-[14px] font-medium">{comparison.also(own.a, own.b, position).join(' · ')}</p>}
        </div>

        {session ? (
          <div className="grid grid-cols-2 gap-2">
            {SIDES.map((side) => {
              const at = nodeAt(scenario, paths[side], position);
              return (
                <section key={side} aria-label={`Path ${side.toUpperCase()}: ${title(side)}`} className="flex min-w-0 flex-col gap-1.5">
                  <h3 className={`${card} flex items-center gap-2 px-3 py-1.5 text-[14px] font-semibold`}>
                    <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-full text-[12px] text-white ${DOT[side]}`}>{side.toUpperCase()}</span>
                    {title(side)}
                  </h3>
                  <div ref={side === 'a' ? slotA : slotB} className="relative grid h-[clamp(150px,26vh,380px)] place-items-center rounded-2xl border border-anatomy/10">
                    {visual === 'text' && <p className="px-4 text-center text-[14px]">Areas in this moment: {at.node.primary.map((id) => AREAS[id].tag).join(', ')}.</p>}
                  </div>
                  <p className={`${card} px-3 py-1.5 text-center text-[13px]`} aria-live="polite">
                    {at.over ? <strong>Session completed</strong> : plainStep(scenarioId, at.node.id).headline}
                  </p>
                </section>
              );
            })}
          </div>
        ) : (
          <>
            <div className="grid gap-2 lg:grid-cols-[1fr_1.1fr_1fr]">
              {SIDES.map((side) => (
                <section key={side} aria-label={`Routine ${side.toUpperCase()}: ${title(side)}`} className={`${card} space-y-1 p-3 ${side === 'a' ? 'lg:order-first' : 'lg:order-last'}`}>
                  <h3 className="flex items-center gap-2 text-[14px] font-semibold">
                    <span aria-hidden className={`grid size-6 place-items-center rounded-full text-[12px] text-white ${DOT[side]}`}>{side.toUpperCase()}</span>
                    {title(side)}
                  </h3>
                  {comparison.params
                    .filter((p) => !p.shared)
                    .map((p) => (
                      <Field key={p.key} param={p} label={`${p.ask ?? p.label} Routine ${side.toUpperCase()}`} value={own[side][p.key]} onChange={(v) => edit(side, p, v)} />
                    ))}
                  <dl className="flex flex-wrap gap-x-4 gap-y-1 border-t border-anatomy/10 pt-2" aria-live="polite">
                    {comparison.metrics(own[side], position).map((m) => (
                      <div key={m.label}>
                        <dt className="text-[11.5px] text-mute">{m.label}</dt>
                        <dd className="font-serif text-xl tabular-nums">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
              <figure className="flex flex-col gap-1.5 lg:order-2">
                <div ref={slotA} className="h-[clamp(200px,34vh,380px)] rounded-2xl border border-anatomy/10" />
                <figcaption className={`${card} p-2 text-center`}>
                  <p className="text-[13px] font-medium">Which brain system do you want to see?</p>
                  <div className="mt-1 flex flex-wrap justify-center gap-1" role="group" aria-label="Brain system">
                    {(Object.keys(SYSTEMS) as SystemId[]).map((id) => (
                      <button key={id} className="chip" aria-pressed={system === id} onClick={() => set({ system: system === id ? null : id })}>
                        {SYSTEMS[id].label}
                      </button>
                    ))}
                  </div>
                  {system && (
                    <div className="mt-1 text-left text-[13px]">
                      <p>{SYSTEMS[system].about}</p>
                      {SYSTEMS[system].claim && (
                        <details open={science || undefined}>
                          <summary className="flex min-h-11 cursor-pointer items-center text-accent">Learn the science</summary>
                          <ClaimNote id={SYSTEMS[system].claim} />
                        </details>
                      )}
                    </div>
                  )}
                  <p className="mt-1 text-[12px] text-mute">The same brain for both routines. It does not change with the days.</p>
                </figcaption>
              </figure>
            </div>
          </>
        )}

        {nameOfInspected && (
          <p className={`${card} flex items-center gap-2 self-center px-3 py-1.5 text-[12px]`} role="status">
            <span aria-hidden className="size-2.5 rounded-full bg-[#6d45b0]" />
            Selected: {nameOfInspected}
            <button className="text-mute underline" onClick={() => set({ inspectId: null })}>
              Clear
            </button>
          </p>
        )}

        <div className={`${card} p-3`}>
          {session && (
            <>
              <div className="mb-2 flex flex-wrap justify-center gap-1" role="group" aria-label="How to compare">
                <button className="chip" aria-pressed={basis === 'task'} onClick={() => setBasis('task')}>
                  Same task, own finish times
                </button>
                <button className="chip" aria-pressed={basis === 'time'} onClick={() => setBasis('time')}>
                  Same amount of time
                </button>
              </div>
              <Tracks scenario={scenario} paths={paths} position={position} max={max} after={basis === 'task' ? 'done' : 'free'} onSeek={(minute) => move({ position: minute, playing: false })} />
            </>
          )}
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
            <button className="grid size-11 place-items-center bg-anatomy text-ink" aria-label={timeline.playing ? 'Pause' : 'Play'} onClick={() => move({ playing: !timeline.playing, position: position >= max ? 0 : position })}>
              <Icon name={timeline.playing ? 'pause' : 'play'} className="size-4" />
            </button>
            <button className="chip" onClick={() => move({ position: before(), playing: false })}>
              ‹ {session ? 'Back' : 'Day before'}
            </button>
            {!session && (
              <input type="range" aria-label="Number of days" aria-valuetext={unit} className="h-11 min-w-40 flex-1" min={0} max={max} step={1} value={position} onChange={(e) => move({ position: Number(e.target.value), playing: false })} />
            )}
            <button className="chip" onClick={() => move({ position: after(), playing: false })}>
              {session ? 'Next' : 'Day after'} ›
            </button>
            <span className="min-w-28 text-center text-[13px] tabular-nums">{unit}</span>
            <select aria-label="Playback speed" className="h-11 rounded-lg border border-anatomy/25 bg-panel px-2 text-[13px]" value={timeline.speed} onChange={(e) => move({ speed: Number(e.target.value) })}>
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
            <button className="chip" onClick={() => move({ position: 0, playing: false })}>
              Restart
            </button>
          </div>
          {!session && (
            <div className="mt-1.5 flex flex-wrap justify-center gap-1" role="group" aria-label="Jump to day">
              {DAY_MARKS.map((d) => (
                <button key={d} className="chip" aria-pressed={position === d} onClick={() => move({ position: d, playing: false })}>
                  {d} {d === 1 ? 'day' : 'days'}
                </button>
              ))}
            </div>
          )}
        </div>

        {session && (
          <>
            <div className="grid gap-2 sm:grid-cols-2">
              {SIDES.map((side) => {
                const at = nodeAt(scenario, paths[side], position);
                const spent = tally(scenario, paths[side], position).time;
                return (
                  <div key={side} className={`${card} space-y-2 p-3`}>
                    <p className="text-[12px] font-semibold text-mute">
                      {side.toUpperCase()} · {at.over ? 'Session completed' : 'Happening now'}
                    </p>
                    <SceneCard key={`${at.node.id}-${at.index}`} scene={at.node.scene} compact />
                    <ul className="space-y-0.5 text-[13px]">
                      {at.node.primary.map((id) => (
                        <li key={id}>
                          <strong>{AREAS[id].tag}.</strong> {AREAS[id].role}
                          {science && <span className="text-mute"> ({structure(id).name})</span>}
                        </li>
                      ))}
                    </ul>
                    <p className="text-[12.5px] text-mute">
                      So far:{' '}
                      {Object.entries(spent)
                        .map(([task, minutes]) => `${TASK_LABEL[task as keyof typeof TASK_LABEL]} ${duration(minutes)}`)
                        .join(' · ') || 'nothing yet'}
                    </p>
                    {science &&
                      at.node.relations.map((id) => (
                        <p key={id} className="text-[12px] text-mute">
                          {RELATIONS[id].label}: {RELATIONS[id].meaning}
                        </p>
                      ))}
                  </div>
                );
              })}
            </div>
            <div className={`${card} overflow-x-auto p-3`}>
              <table className="mx-auto w-full max-w-2xl text-[13px] tabular-nums">
                <thead>
                  <tr className="text-mute">
                    <td />
                    <th scope="colgroup" colSpan={2} className="rounded-t-lg bg-select/10 font-semibold text-anatomy">
                      Up to now
                    </th>
                    <td className="w-3" />
                    <th scope="colgroup" colSpan={2} className="rounded-t-lg bg-anatomy/5 font-semibold text-anatomy">
                      Whole story
                    </th>
                  </tr>
                  <tr className="text-mute">
                    <th scope="col" className="text-left font-normal">
                      What differs
                    </th>
                    <th scope="col" className="bg-select/10 font-normal">A</th>
                    <th scope="col" className="bg-select/10 font-normal">B</th>
                    <td />
                    <th scope="col" className="bg-anatomy/5 font-normal">A</th>
                    <th scope="col" className="bg-anatomy/5 font-normal">B</th>
                  </tr>
                </thead>
                <tbody>
                  {whole.map((r, i) => (
                    <tr key={r.label} className="border-t border-anatomy/10 text-center">
                      <th scope="row" className="py-1 text-left font-normal">
                        {r.label}
                      </th>
                      <td className="bg-select/10">{amount(r, soFar[i]?.a ?? 0)}</td>
                      <td className="bg-select/10">{amount(r, soFar[i]?.b ?? 0)}</td>
                      <td />
                      <td className="bg-anatomy/5">{amount(r, r.a)}</td>
                      <td className="bg-anatomy/5">{amount(r, r.b)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {!session && freed > 0 && (
          <div className={`${card} p-3`}>
            <TimePlanner freed={freed} moved={moved[scenarioId] ?? {}} onChange={(next) => set({ moved: { ...moved, [scenarioId]: next } })} />
          </div>
        )}

        {!session && (
          <div className={`${card} p-3`}>
            <CumulativeChart series={comparison.series} values={own} labels={comparison.labels} day={position} onDay={(day) => move({ position: day, playing: false })} />
          </div>
        )}

        {!session && comparison.day && (
          <div className={`${card} space-y-3 p-3`}>
            <h3 className="eyebrow">A day in each routine</h3>
            {SIDES.map((side) => (
              <DayBar key={side} label={`${side.toUpperCase()} · ${comparison.labels[side]}`} segments={routine(comparison.day!.minutes(own[side]))} plan={side === 'b' && freed > 0 ? fit(freed, moved[scenarioId] ?? {}).given : []} />
            ))}
            <p className="text-[11px] text-mute">Activities cannot overlap or exceed 24 hours. Time freed from one is left unallocated until you give it to another.</p>
          </div>
        )}

        {!session && endpoints.length > 0 && (
          <div className="grid gap-2 md:grid-cols-2">
            {endpoints.map((e) => {
              const claim = claimById(e.claim);
              const shown = position >= e.day;
              return (
                <div key={e.claim} className={`${card} p-3 ${shown ? '' : 'border-dashed'}`}>
                  <p className="eyebrow">Published study · measured at day {e.day}</p>
                  {shown ? (
                    <>
                      <dl className="space-y-1 text-[13px]">
                        <div>
                          <dt className="inline font-semibold">What they studied: </dt>
                          <dd className="inline">{STUDIES[claim.study].design}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">What they saw: </dt>
                          <dd className="inline">{claim.text}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold">Still unknown: </dt>
                          <dd className="inline">What happens between the days they measured, and whether it would happen to you.</dd>
                        </div>
                      </dl>
                      <ClaimNote id={e.claim} hideText />
                      <p className="mt-1 text-[12px] text-mute">A group result under that study’s own rules. It is not either routine above, and not a prediction.</p>
                    </>
                  ) : (
                    <p className="mt-1 text-[12px] text-mute">
                      {STUDIES[claim.study].authors} appears when the timeline reaches day {e.day}. No values are filled in between.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className={`${card} p-3`}>
          <div className="flex flex-wrap items-center gap-2">
            {scenario.experiment && (
              <button className="chip" onClick={() => set({ mode: 'experiment', inspectId: null })}>
                Try the related experiment
              </button>
            )}
            <button className="chip" onClick={() => set({ mode: 'understand', inspectId: null })}>
              Walk a path yourself
            </button>
          </div>
          <details className="mt-2 text-[12px]">
            <summary className="cursor-pointer select-none text-accent">Assumptions, strategies and research</summary>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-mute">
              {(session
                ? ['Both paths share one clock.', 'Step lengths are round illustrative minutes, not measurements.', 'A change of task is counted each time the kind of activity changes.']
                : comparison.assumptions
              ).map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <ul className="mt-2 space-y-2">
              {scenario.strategies.map((s) => (
                <li key={s.title}>
                  <strong className="font-medium">{s.title}.</strong> {s.why}
                  <ClaimNote id={s.claim} />
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </div>
    </div>
  );
}
