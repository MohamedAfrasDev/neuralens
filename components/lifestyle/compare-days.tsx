'use client';

/**
 * Two whole days side by side on one clock, using the comparison brains, chart and time planner that the
 * Scenario Lab already has. Every number is adding up. None says anything about a brain.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { viewPose } from '@/engine/BrainEngine';
import { DAY_MARKS, duration, MAX_DAYS, type PatternId } from '@/lib/compare';
import { claimById, STUDIES, type Study } from '@/lib/claims';
import { activeAt, beatAt, DAY, DAYS, difference, KINDS, lanes, limitScrolling, redistribute, METRIC_IDS, METRICS, totals, type DayId, type MetricId } from '@/lib/lifestyle/day';
import { clockText } from '@/lib/lifestyle/sleep';
import { dayList, useLife } from '@/lib/lifestyle/store';
import { system } from '@/lib/lifestyle/systems';
import { fit } from '@/lib/routine';
import { useLab } from '@/lib/store';
import { CumulativeChart } from '../cumulative-chart';
import { Icon } from '../icons';
import { ClaimNote } from '../scenario-parts';
import { TimePlanner } from '../time-planner';
import { Timeline } from './day';
import { field, goTo, Limits, TurnButton } from './parts';

const SIDES: PatternId[] = ['a', 'b'];
const DOT: Record<PatternId, string> = { a: 'bg-[#b3381a]', b: 'bg-[#0a626e]' };
const card = 'glass p-3';
/** Studies measured on one day only. Each appears when the day counter reaches it. */
const MILESTONES: { metric: MetricId; day: number; claim: string }[] = [
  { metric: 'sleep', day: 7, claim: 'restriction-dose' },
  { metric: 'scrolling', day: 14, claim: 'mobile-rct' },
];

export function CompareDays() {
  const { a, b, custom, limit, moved, set } = useLife();
  const { set: put, visual, science } = useLab();
  const [clock, setClock] = useState(1230);
  const [playing, setPlaying] = useState(false);
  const [days, setDays] = useState(14);
  const [edited, setEdited] = useState(true);
  const [metric, setMetric] = useState<MetricId>('scrolling');
  const wholeB = dayList(b, custom);
  const cap = totals(wholeB).scrolling;
  const allowed = limit === null ? cap : Math.min(limit, cap);
  const freed = cap - allowed;
  // One schedule for each side, read by the timelines, the table, the chart and the brains alike.
  const { lists, unplaced } = useMemo(() => {
    const own = dayList(b, custom);
    const first = dayList(a, custom);
    if (!edited || limit === null) return { lists: { a: first, b: own }, unplaced: 0 };
    const cut = limitScrolling(own, limit);
    const given = Object.fromEntries(fit(totals(own).scrolling - totals(cut).scrolling, moved).given.map((g) => [g.purpose, g.minutes]));
    const after = redistribute(own, cut, given);
    return { lists: { a: first, b: after.list }, unplaced: after.unplaced };
  }, [a, b, custom, limit, moved, edited]);
  const sum = { a: totals(lists.a), b: totals(lists.b) };
  const name = (id: DayId) => DAYS.find((d) => d.id === id)?.name ?? 'Custom day';
  const labels = { a: name(a), b: `${name(b)}${edited && freed > 0 ? ', edited' : ''}` };

  // Which activities are on at this minute, as a string, so the brains change only when they do.
  const key = SIDES.map((s) => { const x = activeAt(lists[s], clock)[0]; return x ? `${x.kind}:${beatAt(x, clock).index}` : ''; }).join('|');
  useEffect(() => {
    const of = (text: string) => {
      const [kind, index] = text.split(':');
      const beat = kind ? KINDS[kind as keyof typeof KINDS].beats[Number(index)] : null;
      return { primary: beat ? beat.visual.primary.flatMap((s) => system(s).ids) : [], supporting: beat ? (beat.visual.supporting ?? []).flatMap((s) => system(s).ids) : [] };
    };
    const [x, y] = key.split('|');
    put({ lifeMarks: { a: of(x), b: of(y) } });
  }, [key, put]);
  useEffect(() => () => put({ lifeMarks: null }), [put]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setClock((m) => { if (m + 15 >= DAY) { setPlaying(false); return DAY - 1; } return m + 15; }), 700);
    return () => clearInterval(timer);
  }, [playing]);

  const slot = useCallback((side: PatternId, node: HTMLDivElement) => {
    put({ slots: { ...useLab.getState().slots, [side]: node } });
    return () => put({ slots: { ...useLab.getState().slots, [side]: undefined } });
  }, [put]);
  const slotA = useCallback((node: HTMLDivElement) => slot('a', node), [slot]);
  const slotB = useCallback((node: HTMLDivElement) => slot('b', node), [slot]);
  const values = { a: sum.a as unknown as Record<string, number>, b: sum.b as unknown as Record<string, number> };

  return (
    <div className="rv-up absolute inset-0">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-14 border-b border-anatomy/10 bg-panel/85 backdrop-blur-md" />
      <div className="scroll-thin pointer-events-auto absolute inset-x-0 bottom-0 top-14 overflow-y-auto overflow-x-hidden px-3 pb-6 pt-2">
        <div className="mx-auto flex max-w-6xl flex-col gap-2">
          <header className={`${card} flex flex-wrap items-center justify-between gap-2`}>
            <div>
              <h1 className="font-serif text-[1.75rem] font-light leading-tight">Two days, side by side</h1>
              <p className="max-w-2xl text-[13.5px]">These comparisons show differences in routines. They cannot predict how your brain will change.</p>
            </div>
            <div className="flex gap-1.5">
              <button className="chip" onClick={() => goTo('home')}>‹ All of Lifestyle</button>
              <button className="chip" onClick={() => goTo('day')}>Edit a day</button>
            </div>
          </header>

          <section aria-label="Main result" className={`${card} text-center`}>
            <p className="eyebrow">{METRICS[metric]} · planned routines, not measured</p>
            <p className="font-serif text-[clamp(1.5rem,3vw,2.2rem)] font-light leading-tight" aria-live="polite">{difference(METRICS[metric], sum.a[metric], sum.b[metric], days)}</p>
            <p className="text-[13.5px] tabular-nums">A: {duration(sum.a[metric] * days)} · B: {duration(sum.b[metric] * days)}. B compared with A, if every day were the same.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-1.5">
              <div role="group" aria-label="Which routines" className="flex gap-1.5">
                <button className="chip" aria-pressed={!edited} onClick={() => setEdited(false)}>Original routines</button>
                <button className="chip" aria-pressed={edited} onClick={() => setEdited(true)}>Edited routines</button>
              </div>
              <label className="flex items-center gap-1.5 text-[13px]">
                Compare
                <select className={field} value={metric} onChange={(e) => setMetric(e.target.value as MetricId)}>{METRIC_IDS.map((m) => <option key={m} value={m}>{METRICS[m]}</option>)}</select>
              </label>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-2">
            {SIDES.map((s) => {
              const now = activeAt(lists[s], clock);
              const beat = now[0] && beatAt(now[0], clock).beat;
              return (
                <section key={s} aria-label={`Routine ${s.toUpperCase()}`} className="flex min-w-0 flex-col gap-1.5">
                  <label className={`${card} flex items-center gap-2 !py-1.5 text-[14px]`}>
                    <span aria-hidden className={`grid size-6 shrink-0 place-items-center text-[12px] text-white ${DOT[s]}`}>{s.toUpperCase()}</span>
                    <span className="sr-only">Routine {s.toUpperCase()}</span>
                    <select className={`${field} min-w-0 flex-1`} value={s === 'a' ? a : b} onChange={(e) => set({ [s]: e.target.value as DayId })}>
                      {DAYS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                      <option value="custom" disabled={!custom.length}>{custom.length ? 'Custom day' : 'Custom day (make one first)'}</option>
                    </select>
                  </label>
                  <div ref={s === 'a' ? slotA : slotB} className="relative grid h-[clamp(140px,30vh,360px)] place-items-center border border-anatomy/10">
                    {visual === 'text' && <p className="px-3 text-center text-[13.5px]">{beat ? `Would be marked: ${beat.visual.primary.map((x) => system(x).tag.toLowerCase()).join(', ')}.` : 'Nothing marked.'}</p>}
                  </div>
                  <div className={`${card} min-h-24 !py-2 text-[13.5px]`} aria-live={playing ? 'off' : 'polite'}>
                    <p className="font-medium">{now.length ? now.map((x) => KINDS[x.kind].name).join(' with ') : 'Unallocated'}</p>
                    <p className="max-sm:hidden">{beat ? beat.simple : 'Time with nothing planned.'}</p>
                    {beat && <p className="text-[12.5px] text-mute">{beat.visual.primary.map((x) => (science ? system(x).name : system(x).tag)).join(' · ')}</p>}
                  </div>
                </section>
              );
            })}
          </div>

          <section aria-label="One clock for both" className={card}>
            <div className="flex items-center justify-center gap-2">
              <button className="grid size-11 place-items-center bg-anatomy text-ink" aria-label={playing ? 'Pause' : 'Play both days'} onClick={() => { if (clock >= DAY - 1) setClock(0); setPlaying(!playing); }}><Icon name={playing ? 'pause' : 'play'} className="size-4" /></button>
              <span className="min-w-16 font-serif text-2xl tabular-nums">{clockText(clock)}</span>
              <button className="chip" onClick={() => { setPlaying(false); setClock(0); }}>Midnight</button>
              <button className="chip" onClick={() => { setPlaying(false); setClock(720); }}>Noon</button>
              <TurnButton className="chip" />
              {visual !== 'text' && <button className="chip" onClick={() => { put({ turn: 0 }); window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...viewPose('left'), reset: true } })); }}>Reset view</button>}
            </div>
            {SIDES.map((s) => (
              <div key={s} className="flex items-start gap-2">
                <span aria-hidden className={`mt-6 grid size-6 shrink-0 place-items-center text-[12px] text-white ${DOT[s]}`}>{s.toUpperCase()}</span>
                <div className="min-w-0 flex-1"><Timeline list={lists[s]} row={lanes(lists[s])} picked={null} start={clock} label={`Routine ${s.toUpperCase()}`} /></div>
              </div>
            ))}
            <input type="range" className="h-11 w-full" aria-label="Time of day for both routines" aria-valuetext={clockText(clock)} min={0} max={DAY - 1} step={5} value={clock} onChange={(e) => { setPlaying(false); setClock(Number(e.target.value)); }} />
          </section>

          <section aria-label="Scrolling in routine B" className={card}>
            <h2 className="font-serif text-xl font-light">What if routine B had less scrolling?</h2>
            {cap > 0 ? (
              <label className="block text-[14px]">
                <span className="flex justify-between"><span>Scrolling in B each day</span><span className="tabular-nums">{duration(allowed)}</span></span>
                <input type="range" className="h-11 w-full" min={0} max={cap} step={15} value={allowed} aria-valuetext={duration(allowed)} onChange={(e) => { setEdited(true); set({ limit: Number(e.target.value) }); }} />
              </label>
            ) : <p className="text-[14px]">Routine B has no scrolling to change.</p>}
            {freed > 0 && <TimePlanner freed={freed} moved={moved} onChange={(next) => { setEdited(true); set({ moved: next }); }} />}
            {freed > 0 && <p className="text-[12.5px] text-mute">Each purpose is placed into the freed times on routine B’s timeline.{unplaced > 0 && ` ${duration(unplaced)} could not be placed, because it would clash with something else then, so it stays unallocated.`}</p>}
          </section>

          <section aria-label="Totals" className={`${card} overflow-x-auto`}>
            <h2 className="font-serif text-xl font-light">Adding it up</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5" role="group" aria-label="Number of days">
              <button className="chip" aria-pressed={days === 0} onClick={() => setDays(0)}>Start</button>
              {DAY_MARKS.map((d) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{d} {d === 1 ? 'day' : 'days'}</button>)}
            </div>
            <table className="mt-2 w-full text-[13.5px] tabular-nums">
              <thead><tr className="text-left text-mute"><th scope="col" className="font-normal">Time for</th><th scope="col" className="font-normal">A, a day</th><th scope="col" className="font-normal">B, a day</th><th scope="col" className="font-normal">A, {days} days</th><th scope="col" className="font-normal">B, {days} days</th></tr></thead>
              <tbody>
                {[...METRIC_IDS.map((m) => [m, METRICS[m]] as const), ['free', 'Unallocated'] as const].map(([m, label]) => {
                  const B = sum.b[m];
                  return <tr key={m} className="border-t border-anatomy/10"><th scope="row" className="py-1.5 pr-2 text-left font-normal">{label}</th><td>{duration(sum.a[m])}</td><td>{duration(B)}</td><td>{duration(sum.a[m] * days)}</td><td>{duration(B * days)}</td></tr>;
                })}
              </tbody>
            </table>
            <p className="mt-1 text-[12.5px] text-mute">If every day were the same. On the start day both totals are zero, and the brain is the same in both.</p>
          </section>

          <section aria-label="Day by day" className={card}>
            <div className="mt-2"><CumulativeChart series={{ label: `${METRICS[metric]}, added up`, unit: 'h', value: (v, d) => (v[metric] * d) / 60 }} values={values} labels={labels} day={days} onDay={setDays} /></div>
          </section>

          <section aria-label="Research milestones" className="grid gap-2 md:grid-cols-2">
            {!MILESTONES.some((m) => m.metric === metric) && <p className={`${card} text-[13.5px] md:col-span-2`}>No study here measured a change in {METRICS[metric].toLowerCase()} in a way that fits this comparison, so none is shown.</p>}
            {MILESTONES.filter((m) => m.metric === metric).map((m) => {
              const claim = claimById(m.claim);
              return (
                <div key={m.claim} className={`${card} ${days >= m.day ? '' : 'border-dashed'}`}>
                  <p className="eyebrow">Published study · measured at day {m.day}</p>
                  {days >= m.day ? <><p className="text-[14px]">{claim.text}</p><dl className="mt-1 text-[12.5px]">{([['Who', 'population'], ['What they did', 'intervention'], ['What was measured', 'outcomes'], ['Limits', 'limitations']] as const).map(([label, key]) => { const value = (STUDIES[claim.study] as Study)[key]; return value ? <div key={key}><dt className="inline text-mute">{label}: </dt><dd className="inline">{value}</dd></div> : null; })}</dl><p className="mt-1 text-[12.5px] text-mute">Those people followed the study’s rules, not these routines.</p><ClaimNote id={m.claim} hideText /></> : <p className="text-[13px] text-mute">Shown when you reach day {m.day}. Nothing is filled in before it.</p>}
                </div>
              );
            })}
          </section>

          <div className={card}><Limits items={['Adding up minutes cannot show what happens in a brain.', `The totals stop at ${MAX_DAYS} days. No score is given to either routine.`, 'Time set aside for sleep is not the same as time asleep.']} /></div>
        </div>
      </div>
    </div>
  );
}
