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
import { headline as differs, measures, nodeAt, pathMinutes, segments, validPath } from '@/lib/graph';
import { routine, DAY, type Segment } from '@/lib/routine';
import { RELATIONS } from '@/lib/relations';
import { SCENARIOS, scenarioById, TASK_LABEL } from '@/lib/scenarios';
import { useLab } from '@/lib/store';
import { CumulativeChart } from './cumulative-chart';
import { SceneCard } from './scene-card';
import { Tracks } from './tracks';
import { ClaimNote, ModeTabs, pickScenario } from './scenario-parts';

const SIDES: PatternId[] = ['a', 'b'];
const DOT: Record<PatternId, string> = { a: 'bg-[#d68a1f]', b: 'bg-[#17879f]' };
const SEGMENT: Record<Segment['id'], string> = {
  sleep: 'bg-[#8d97b0]',
  study: 'bg-[#4f7d5c]',
  scroll: 'bg-[#b35c2e]',
  other: 'bg-[#b7ac98]',
  free: 'bg-[repeating-linear-gradient(45deg,#e8e5df_0_4px,#fff_4px_8px)]',
};
const card = 'glass pointer-events-auto';

function Field({ param, value, onChange, label }: { param: Param; value: number; onChange: (v: number) => void; label: string }) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11.5px] text-mute">
      <span className="min-w-0">
        {param.label}
        {param.unit && ` (${param.unit})`}
      </span>
      <input
        type="number"
        aria-label={label}
        className="w-18 shrink-0 rounded-md border border-anatomy/15 bg-panel px-1.5 py-1 text-right text-[12px] tabular-nums text-anatomy"
        min={param.min}
        max={param.max}
        step={param.step}
        value={value}
        onChange={(e) => e.target.value !== '' && onChange(Number(e.target.value))}
      />
    </label>
  );
}

function DayBar({ segments, label }: { segments: Segment[]; label: string }) {
  const [picked, setPicked] = useState<Segment['id'] | null>(null);
  const chosen = segments.find((s) => s.id === picked);
  return (
    <div>
      <div className="flex justify-between text-[11.5px] text-mute">
        <span>{label}</span>
        <span>24 h</span>
      </div>
      <div className="mt-1 flex h-6 overflow-hidden rounded-md border border-anatomy/15" role="group" aria-label={`${label}: a 24-hour day`}>
        {segments.map(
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
        {chosen ? `${chosen.label}: ${duration(chosen.minutes)} of the day` : `${duration(segments.find((s) => s.id === 'free')!.minutes)} unallocated`}
      </p>
    </div>
  );
}

export function CompareView() {
  const { scenarioId, timeline, values, set, lab, inspectId, regions, ownPatterns } = useLab();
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

  const title = (side: PatternId) => (ownPatterns[scenarioId]?.[side] && session ? 'Your path' : session ? scenario.patterns[side].label : comparison.labels[side]);
  const unit = session ? `${duration(position)} of ${duration(max)}` : `Day ${position} of ${max}`;
  // At the very start there is nothing to add up yet, so the whole session is summarised.
  const through = position === 0 ? max : position;
  const rows = session ? measures(scenario, paths, through) : [];
  const headline = session ? differs(rows) : comparison.difference(own.a, own.b, position);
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
          <details className="relative ml-auto text-[12px]">
            <summary className="chip cursor-pointer list-none">Settings ▾</summary>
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

        {session ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {SIDES.map((side) => {
              const at = nodeAt(scenario, paths[side], position);
              return (
                <section key={side} aria-label={`Pattern ${side.toUpperCase()}: ${title(side)}`} className="flex min-w-0 flex-col gap-1.5">
                  <div className={`${card} flex items-baseline justify-between gap-2 px-3 py-1.5`}>
                    <h3 className="flex items-center gap-2 text-[13px] font-medium">
                      <span aria-hidden className={`size-2.5 rounded-full ${DOT[side]}`} />
                      {side.toUpperCase()} · {title(side)}
                    </h3>
                    <p className="shrink-0 text-[11.5px] text-mute">{at.over ? 'Finished' : TASK_LABEL[at.node.task]}</p>
                  </div>
                  <div ref={side === 'a' ? slotA : slotB} className="relative h-[clamp(180px,30vh,420px)] rounded-2xl border border-anatomy/10" />
                  <div className={`${card} grid gap-2 p-2.5 md:grid-cols-2`}>
                    <SceneCard key={`${at.node.id}-${at.index}`} scene={at.node.scene} compact />
                    <div className="text-[12px]">
                      <p className="font-medium leading-snug">{at.over ? 'Path complete' : at.node.title}</p>
                      <p className="mt-0.5 text-[11.5px] text-mute">
                        {at.node.primary.map((id) => structure(id).name).join(', ')}
                      </p>
                      {at.node.relations.map((id) => (
                        <p key={id} className="mt-1 text-[11.5px] leading-snug">
                          <span className="font-medium">{RELATIONS[id].label}:</span> <span className="text-mute">{RELATIONS[id].meaning}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-2 lg:grid-cols-[1fr_1.1fr_1fr]">
            {SIDES.map((side) => (
              <section key={side} aria-label={`Pattern ${side.toUpperCase()}: ${title(side)}`} className={`${card} p-3 ${side === 'a' ? 'lg:order-first' : 'lg:order-last'}`}>
                <h3 className="flex items-center gap-2 text-[13px] font-medium">
                  <span aria-hidden className={`size-2.5 rounded-full ${DOT[side]}`} />
                  {side.toUpperCase()} · {title(side)}
                </h3>
                <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1" aria-live="polite">
                  {comparison.metrics(own[side], position).map((m) => (
                    <div key={m.label}>
                      <dt className="text-[11px] text-mute">{m.label}</dt>
                      <dd className="font-serif text-xl tabular-nums">{m.value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-2 space-y-1 border-t border-anatomy/10 pt-2">
                  {comparison.params
                    .filter((p) => !p.shared)
                    .map((p) => (
                      <Field key={p.key} param={p} label={`${p.label}, pattern ${side.toUpperCase()}`} value={own[side][p.key]} onChange={(v) => edit(side, p, v)} />
                    ))}
                </div>
              </section>
            ))}
            <figure className="flex flex-col lg:order-2">
              <div ref={slotA} className="h-[clamp(200px,34vh,380px)] rounded-2xl border border-anatomy/10" />
              <figcaption className={`${card} mt-1.5 self-center px-3 py-1.5 text-center text-[11.5px] text-mute`}>
                One reference brain for both: {comparison.reference.map((id) => structure(id).name.toLowerCase()).join(', ')}. It does not change with the day.
              </figcaption>
            </figure>
          </div>
        )}

        {nameOfInspected && (
          <p className={`${card} flex items-center gap-2 self-center px-3 py-1.5 text-[12px]`} role="status">
            <span aria-hidden className="size-2.5 rounded-full bg-[#6a4c93]" />
            Selected: {nameOfInspected}
            <button className="text-mute underline" onClick={() => set({ inspectId: null })}>
              Clear
            </button>
          </p>
        )}

        <div className={`${card} p-3`}>
          <p className="text-center" aria-live="polite">
            <strong className="font-serif text-2xl font-light tabular-nums">{headline}</strong>
          </p>
          {session && (
            <>
              <p className="text-center text-[11.5px] text-mute">
                {through === max ? 'Over the whole session' : `In the first ${duration(through)}`} · illustrative minutes, not measurements
              </p>
              <div className="mt-3">
                <Tracks scenario={scenario} paths={paths} position={position} max={max} onSeek={(minute) => move({ position: minute, playing: false })} />
              </div>
            </>
          )}
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
            <button className="size-9 rounded-full bg-anatomy text-ink" aria-label={timeline.playing ? 'Pause' : 'Play'} onClick={() => move({ playing: !timeline.playing, position: position >= max ? 0 : position })}>
              {timeline.playing ? '❚❚' : '▶'}
            </button>
            <button className="chip" aria-label={session ? 'Previous event' : 'Previous day'} onClick={() => move({ position: before(), playing: false })}>
              ‹
            </button>
            {!session && (
              <input type="range" aria-label="Timeline" aria-valuetext={unit} className="min-w-40 flex-1" min={0} max={max} step={1} value={position} onChange={(e) => move({ position: Number(e.target.value), playing: false })} />
            )}
            <button className="chip" aria-label={session ? 'Next event' : 'Next day'} onClick={() => move({ position: after(), playing: false })}>
              ›
            </button>
            <span className="min-w-28 text-center text-[12.5px] tabular-nums">{unit}</span>
            <select aria-label="Speed" className="rounded-lg border border-anatomy/15 bg-panel px-1.5 py-1.5 text-[12px]" value={timeline.speed} onChange={(e) => move({ speed: Number(e.target.value) })}>
              {[0.5, 1, 2, 4].map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
            <button className="chip" onClick={() => move({ position: 0, playing: false })}>
              Reset
            </button>
          </div>
          {session && (
            <>
              <table className="mx-auto mt-2 w-full max-w-lg text-[12px] tabular-nums">
                <thead className="text-mute">
                  <tr>
                    <th className="text-left font-normal">Difference</th>
                    <th className="text-right font-normal">A</th>
                    <th className="text-right font-normal">B</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-anatomy/10">
                      <th scope="row" className="py-0.5 text-left font-normal">
                        {r.label}
                      </th>
                      <td className="text-right">{r.unit === 'min' ? duration(r.a) : r.a}</td>
                      <td className="text-right">{r.unit === 'min' ? duration(r.b) : r.b}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
          {!session && (
            <div className="mt-1.5 flex flex-wrap justify-center gap-1" role="group" aria-label="Jump to day">
              {DAY_MARKS.map((d) => (
                <button key={d} className="chip" aria-pressed={position === d} onClick={() => move({ position: d, playing: false })}>
                  Day {d}
                </button>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-center text-[11px] text-mute">
            {session
              ? 'Different highlights show which processes are being explained, not different activation levels.'
              : 'Arithmetic on your own figures. It does not forecast anything about a brain.'}
          </p>
        </div>

        {!session && (
          <div className={`${card} p-3`}>
            <CumulativeChart series={comparison.series} values={own} labels={comparison.labels} day={position} onDay={(day) => move({ position: day, playing: false })} />
          </div>
        )}

        {!session && comparison.day && (
          <div className={`${card} space-y-3 p-3`}>
            <h3 className="eyebrow">A day in each routine</h3>
            {SIDES.map((side) => (
              <DayBar key={side} label={`${side.toUpperCase()} · ${comparison.labels[side]}`} segments={routine(comparison.day!.minutes(own[side]))} />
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
                      <ClaimNote id={e.claim} />
                      <p className="mt-1 text-[11px] text-mute">A group result under that study’s own intervention. It is not either routine above, and not a prediction.</p>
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
                Try the related experiment →
              </button>
            )}
            <button className="chip" onClick={() => set({ mode: 'understand', inspectId: null })}>
              Walk a path yourself →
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
