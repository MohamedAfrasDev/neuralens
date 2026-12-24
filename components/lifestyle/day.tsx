'use client';

/**
 * A whole day played on the brain. One GSAP timeline moves the clock; the clock decides the activity, the
 * moment inside it, the light and what the brain marks. It is a story about activities, not a recording.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { duration } from '@/lib/compare';
import { activeAt, addActivity, beatAt, compatible, DAY, DAYS, KIND_IDS, KINDS, lanes, METRIC_IDS, METRICS, moveActivity, nightness, removeActivity, resizeActivity, sorted, STEP, totals, type DayId, type Kind, type RoutineActivity } from '@/lib/lifestyle/day';
import { clockText, parseClock } from '@/lib/lifestyle/sleep';
import { dayList, useLife } from '@/lib/lifestyle/store';
import { system, type SystemId } from '@/lib/lifestyle/systems';
import { useLab } from '@/lib/store';
import { Icon } from '../icons';
import { ReadAloud } from '../read-aloud';
import { ClaimNote } from '../scenario-parts';
import { ActivityScene } from './activity-scene';
import { LifeIcon, Plate } from './life-icon';
import { field, goTo, openHash, Row, summary, TurnButton, useBrain, more } from './parts';

/** Seconds for the whole day at normal speed. */
const PLAY_SECONDS = 80;
const JUMPS = [['Morning', 420], ['Afternoon', 780], ['Evening', 1110], ['Night', 1380]] as const;
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Every point where the picture changes, so stepping lands on something new. */
function momentsOf(list: readonly RoutineActivity[]): number[] {
  const at = new Set<number>([0]);
  for (const a of list) KINDS[a.kind].beats.forEach((_, i, all) => at.add(Math.ceil(a.start + (i / all.length) * a.duration)));
  for (const a of list) if (a.start + a.duration < DAY) at.add(a.start + a.duration);
  return [...at].sort((x, y) => x - y);
}

/** Activities in order, with the unallocated stretches written out between them. */
function dayRows(list: readonly RoutineActivity[]) {
  const rows: { start: number; end: number; name: string; free?: boolean }[] = [];
  let reach = 0;
  for (const a of sorted(list)) {
    if (a.start > reach) rows.push({ start: reach, end: a.start, name: 'Unallocated', free: true });
    rows.push({ start: a.start, end: a.start + a.duration, name: KINDS[a.kind].name });
    reach = Math.max(reach, a.start + a.duration);
  }
  if (reach < DAY) rows.push({ start: reach, end: DAY, name: 'Unallocated', free: true });
  return rows;
}

export function DayExplorer() {
  const { dayId, custom, set } = useLife();
  const science = useLab((s) => s.science);
  const textOnly = useLab((s) => s.visual === 'text');
  const list = dayList(dayId, custom);
  const [clock, setClock] = useState(420);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const now = useRef(clock);
  const head = useRef<HTMLSpanElement>(null);

  const active = activeAt(list, clock);
  const lead = active[0];
  const moment = lead ? beatAt(lead, clock) : null;
  const second = active[1];
  const free = !lead;
  // The activity going along with the main one adds its areas quietly.
  const visual = moment
    ? { ...moment.beat.visual, supporting: [...new Set([...(moment.beat.visual.supporting ?? []), ...(second ? beatAt(second, clock).beat.visual.primary : [])])].filter((s) => !moment.beat.visual.primary.includes(s)).slice(0, 3) as SystemId[] }
    : null;
  useBrain(visual);

  /** Moves the playhead and the light every frame; React only hears about whole minutes. */
  const show = useCallback((minute: number) => {
    now.current = minute;
    if (head.current) head.current.style.left = `${(minute / DAY) * 100}%`;
    document.documentElement.style.setProperty('--night', nightness(minute).toFixed(3));
  }, []);
  const seek = useCallback((minute: number) => {
    const to = Math.min(DAY - 1, Math.max(0, Math.round(minute)));
    setPlaying(false);
    setClock(to);
    show(to);
  }, [show]);
  useLayoutEffect(() => show(now.current), [show]);
  useEffect(() => () => void document.documentElement.style.removeProperty('--night'), []);

  useEffect(() => {
    if (!playing) return;
    const moments = momentsOf(list);
    if (still()) {
      // Less motion: one still picture after another.
      const timer = setInterval(() => {
        const next = moments.find((m) => m > now.current);
        if (next === undefined) return setPlaying(false);
        show(next);
        setClock(next);
      }, 4500 / speed);
      return () => clearInterval(timer);
    }
    const state = { t: now.current };
    let last = -1;
    const tween = gsap.to(state, {
      t: DAY - 1, ease: 'none', duration: (PLAY_SECONDS * (DAY - 1 - now.current)) / DAY / speed,
      onUpdate: () => {
        show(state.t);
        const minute = Math.floor(state.t);
        // The clock face moves in five-minute steps, and exactly on every change of activity.
        if (minute - last >= 5 || moments.some((m) => m > last && m <= minute)) { last = minute; setClock(minute); }
      },
      onComplete: () => { setClock(DAY - 1); setPlaying(false); },
    });
    return () => void tween.kill();
  }, [playing, speed, list, show]);

  // Each new moment slides in, together with the camera flight the brain makes for it.
  const momentKey = lead && moment ? `${lead.id}-${moment.index}` : 'free';
  useEffect(() => {
    if (!card.current || still()) return;
    const tween = gsap.fromTo(card.current.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
    return () => void tween.revert();
  }, [momentKey]);

  const step = (direction: 1 | -1) => {
    const moments = momentsOf(list);
    seek((direction === 1 ? moments.find((m) => m > clock) : [...moments].reverse().find((m) => m < clock)) ?? clock);
  };

  /** Editing an example makes it the person's own day; the example itself never changes. */
  const save = (next: RoutineActivity[]) => { setPlaying(false); set({ custom: next, dayId: 'custom' }); };
  const choose = (id: DayId) => { setPlaying(false); setPicked(null); setMessage(''); set({ dayId: id }); if (id === 'custom') setEditing(true); };
  const chosen = list.find((a) => a.id === picked);
  const t = totals(list);
  const row = lanes(list);
  const template = DAYS.find((d) => d.id === dayId);

  const change = (next: RoutineActivity[], wanted: string, id: string) => {
    const after = next.find((a) => a.id === id);
    save(next);
    if (after) { seek(after.start); setMessage(`${KINDS[after.kind].name} is now ${clockText(after.start)} to ${clockText(after.start + after.duration)}.${wanted === clockText(after.start) || wanted === String(after.duration) ? '' : ' That was the closest that fits.'}`); }
  };
  const add = (kind: Kind) => {
    const result = addActivity(list, kind, clock);
    if (!result) return setMessage('The day is full. Shorten or remove something first.');
    save(result.list);
    setPicked(result.id);
    const a = result.list.find((x) => x.id === result.id)!;
    setMessage(`${KINDS[kind].name} added at ${clockText(a.start)} for ${duration(a.duration)}.`);
    seek(a.start);
  };

  return (
    <>
      <section data-dock="left" aria-label="Happening now" className="rv-left glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:left-4 lg:top-16 lg:max-h-[calc(100%-19rem)] lg:w-[min(330px,31vw)] lg:overflow-y-auto">
        <div className="flex items-baseline justify-between">
          <p className="eyebrow">A day in your brain</p>
          <p className="font-serif text-2xl tabular-nums" aria-hidden>{clockText(clock)}</p>
        </div>
        <div ref={card} aria-live={playing ? 'off' : 'polite'} className="mt-2 space-y-2">
          {lead && moment ? (
            <>
              <div className="flex items-center gap-3">
                <Plate name={KINDS[lead.kind].icon} className="size-14" />
                <div>
                  <p className="text-[13px] text-mute">{KINDS[lead.kind].name}{second && ` with ${KINDS[second.kind].name.toLowerCase()}`}</p>
                  <h1 className="font-serif text-[1.55rem] font-light leading-tight">{moment.beat.title}</h1>
                </div>
              </div>
              <ActivityScene kind={lead.kind} waking={lead.kind === 'sleep' && (lead.start + lead.duration - clock + 1440) % 1440 <= 30} />
              <p className="text-[15.5px] leading-relaxed">{moment.beat.simple}</p>
              <button className="chip w-full !text-left" onClick={() => openHash(KINDS[lead.kind].learn.hash)}>{KINDS[lead.kind].learn.label} ›</button>
              <ul className="text-[13px]">
                {[...visual!.primary.map((s) => [s, true] as const), ...visual!.supporting.map((s) => [s, false] as const)].map(([s, main]) => (
                  <li key={s} className="flex items-start gap-2 border-t border-anatomy/10 py-1.5">
                    <span aria-hidden className={`mt-1 size-2.5 shrink-0 border border-select ${main ? 'bg-select' : 'bg-select/20'}`} />
                    <span><strong className="font-medium">{science ? system(s).name : system(s).tag}.</strong> {system(s).role}</span>
                  </li>
                ))}
              </ul>
              <details className={more} open={science || undefined}>
                <summary className={summary}>Why does this happen?</summary>
                <div className="space-y-2 pb-1">
                  <ClaimNote key={moment.beat.claim} id={moment.beat.claim} />
                </div>
              </details>
            </>
          ) : (
            <>
              <h1 className="font-serif text-[1.55rem] font-light leading-tight">Nothing planned here.</h1>
              <p className="text-[15.5px] leading-relaxed">This time is unallocated. It does not have to be filled.</p>
              {list.length === 0 && <button className="chip" onClick={() => setEditing(true)}>Add your first activity</button>}
            </>
          )}
        </div>
        {!playing && lead && moment && <div className="mt-2"><ReadAloud key={momentKey} text={`${KINDS[lead.kind].name}. ${moment.beat.title}. ${moment.beat.simple}`} /></div>}
        {textOnly && lead && <p className="mt-2 text-[13px] text-mute">The list above names what the brain picture would mark.</p>}
        <p className="mt-2 border-t border-select/50 pt-2 text-[12.5px] leading-relaxed">An explanation of activities, not a recording of a brain. The order and speed are for telling the story.</p>
      </section>

      <section data-dock="right" aria-label="Your day" className="rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:right-4 lg:top-16 lg:max-h-[calc(100%-19rem)] lg:w-[min(310px,29vw)] lg:overflow-y-auto">
        <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Choose a day">
          {[...DAYS.map((d) => [d.id, d.name] as const), ['custom', 'Custom day'] as const].map(([id, name]) => <button key={id} className="chip !px-1.5" aria-pressed={dayId === id} onClick={() => choose(id)}>{name}</button>)}
        </div>
        <p className="mt-2 text-[13px] leading-relaxed">{template ? `${template.about} An invented example, not advice.` : 'Your own day, kept in this browser.'}</p>
        <dl className="mt-2 text-[13.5px] tabular-nums">
          {METRIC_IDS.map((m) => <div key={m} className="flex justify-between border-t border-anatomy/10 py-1"><dt>{METRICS[m]}</dt><dd>{duration(t[m])}</dd></div>)}
          <div className="flex justify-between border-t border-anatomy/30 py-1 font-medium"><dt>Unallocated</dt><dd>{duration(t.free)}</dd></div>
        </dl>
        {t.shared > 0 && <p className="text-[12.5px] text-mute">{duration(t.shared)} of the day has two things at once. It is counted once.</p>}
        <button className="chip mt-2 w-full" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? 'Close editing' : 'Change this day'}</button>
        {editing && (
          <div className="mt-2 space-y-2">
            {template && <p className="text-[12.5px] text-mute">Changes are made to a copy, called Custom day.</p>}
            <Row label="Activity">
              <select className={`${field} max-w-44`} value={picked ?? ''} onChange={(e) => { setPicked(e.target.value || null); const a = list.find((x) => x.id === e.target.value); if (a) seek(a.start); }}>
                <option value="">Choose one</option>
                {sorted(list).map((a) => <option key={a.id} value={a.id}>{clockText(a.start)} {KINDS[a.kind].name}</option>)}
              </select>
            </Row>
            {chosen && (
              <>
                <Row label="Starts at"><input key={`${chosen.id}-${chosen.start}`} type="time" step={STEP * 60} className={field} defaultValue={clockText(chosen.start)} onBlur={(e) => { const m = parseClock(e.target.value); if (m !== null && m !== chosen.start) change(moveActivity(list, chosen.id, m), e.target.value, chosen.id); }} /></Row>
                <div className="grid grid-cols-2 gap-1.5">
                  <button className="chip" onClick={() => change(moveActivity(list, chosen.id, chosen.start - STEP), '', chosen.id)}>Earlier</button>
                  <button className="chip" onClick={() => change(moveActivity(list, chosen.id, chosen.start + STEP), '', chosen.id)}>Later</button>
                </div>
                <Row label="Lasts">
                  <span className="flex items-center gap-1.5">
                    <button className="chip !px-3.5" aria-label="15 minutes shorter" disabled={chosen.duration <= STEP} onClick={() => change(resizeActivity(list, chosen.id, chosen.duration - STEP), String(chosen.duration - STEP), chosen.id)}>−</button>
                    <span className="min-w-20 text-center tabular-nums">{duration(chosen.duration)}</span>
                    <button className="chip !px-3.5" aria-label="15 minutes longer" onClick={() => change(resizeActivity(list, chosen.id, chosen.duration + STEP), String(chosen.duration + STEP), chosen.id)}>+</button>
                  </span>
                </Row>
                <button className="chip w-full" onClick={() => { save(removeActivity(list, chosen.id)); setPicked(null); setMessage(`${KINDS[chosen.kind].name} removed. The time is now unallocated.`); }}>Remove {KINDS[chosen.kind].name.toLowerCase()}</button>
              </>
            )}
            <p className="border-t border-anatomy/15 pt-2 text-[13.5px] font-medium">Add near {clockText(clock)}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {KIND_IDS.map((k) => <button key={k} className="chip flex items-center gap-1.5 !px-2 !text-left" onClick={() => add(k)}><LifeIcon name={KINDS[k].icon} className="size-4" /> {KINDS[k].name}</button>)}
            </div>
            <p className="text-[12.5px] text-mute">Some things can share a time, such as {KINDS.meal.name.toLowerCase()} and {KINDS.social.name.toLowerCase()}{compatible('meal', 'social') ? '' : ' (not now)'}. Others take turns.</p>
            {dayId === 'custom' && list.length > 0 && <button className="chip w-full" onClick={() => { save([]); setPicked(null); setMessage('Your day is empty.'); }}>Clear my day</button>}
          </div>
        )}
        <p role="status" className="mt-2 text-[13px]">{message}</p>
        <details className={`${more} mb-2`}>
          <summary className={summary}>See the day as a list</summary>
          <ol className="pb-1 text-[13px] tabular-nums">
            {dayRows(list).map((r) => (
              <li key={`${r.start}-${r.name}`} className="border-t border-anatomy/10">
                <button className="flex min-h-11 w-full items-center justify-between gap-2 text-left" onClick={() => seek(r.start)}>
                  <span>{clockText(r.start)} to {clockText(r.end)}</span>
                  <span className={r.free ? 'text-mute' : 'font-medium'}>{r.name}</span>
                </button>
              </li>
            ))}
          </ol>
        </details>
        <button className="chip w-full" onClick={() => goTo('compare')}>Compare two days ›</button>
      </section>

      <section data-dock="bottom" data-lift aria-label="24-hour timeline" className="rv-up shrink-0 max-lg:order-first lg:pointer-events-none lg:absolute lg:inset-x-4 lg:bottom-4">
        <div className="glass mx-auto max-w-[1500px] p-3 lg:pointer-events-auto">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button className="chip" onClick={() => step(-1)} aria-label="Previous moment">‹</button>
            <button className="flex min-h-11 items-center gap-2 bg-anatomy px-4 text-[14px] font-medium text-ink" onClick={() => { if (clock >= DAY - 1) { show(0); setClock(0); } setPlaying(!playing); }}>
              <Icon name={playing ? 'pause' : 'play'} className="size-4" /> {playing ? 'Pause' : 'Play the day'}
            </button>
            <button className="chip" onClick={() => step(1)} aria-label="Next moment">›</button>
            <span className="flex flex-wrap gap-1" role="group" aria-label="Jump to">
              {JUMPS.map(([name, m]) => <button key={name} className="chip max-sm:!px-2" onClick={() => seek(m)}>{name}</button>)}
            </span>
            <TurnButton className="chip" />
            <select aria-label="Speed" className={`${field} max-sm:hidden`} value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>{[0.5, 1, 2].map((s) => <option key={s} value={s}>{s}×</option>)}</select>
          </div>
          <Timeline list={list} row={row} picked={lead?.id ?? null} onPick={(a) => { setPicked(a.id); seek(a.start); }} head={head} start={clock}>
            <input type="range" min={0} max={DAY - 1} step={5} value={clock} onChange={(e) => seek(Number(e.target.value))} aria-label="Time of day" aria-valuetext={`${clockText(clock)}, ${free ? 'unallocated' : active.map((a) => KINDS[a.kind].name).join(' with ')}`} className="h-11 w-full" />
          </Timeline>
        </div>
      </section>
    </>
  );
}

/** The day as two rows of blocks. The slider underneath is the keyboard and touch way through it. */
export function Timeline({ list, row, picked, onPick, head, start, children, label = 'Activities' }: {
  list: readonly RoutineActivity[]; row: Map<string, number>; picked: string | null; onPick?: (a: RoutineActivity) => void;
  head?: React.Ref<HTMLSpanElement>; start: number; children?: React.ReactNode; label?: string;
}) {
  // Where nothing can be picked, the blocks are pictures and not controls.
  const Block = onPick ? 'button' : 'span';
  return (
    <div className="mt-2">
      <div className="relative h-16 border border-anatomy/25 bg-[repeating-linear-gradient(45deg,#f1e6da_0_4px,#fffdf9_4px_8px)]" role="group" aria-label={label}>
        <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: 'linear-gradient(90deg,#4a5473 0 21%,#d9a441 27%,#efe3bd 40% 62%,#c9824a 76%,#4a5473 83%)' }} />
        {sorted(list).map((a) => {
          const k = KINDS[a.kind];
          const two = list.some((o) => o.id !== a.id && o.start < a.start + a.duration && a.start < o.start + o.duration);
          const lane = row.get(a.id) ?? 0;
          const wide = a.duration >= 60;
          return (
            <Block key={a.id} role={onPick ? undefined : 'img'} aria-pressed={onPick ? picked === a.id : undefined} aria-label={`${k.name}, ${clockText(a.start)} to ${clockText(a.start + a.duration)}`} title={`${k.name}, ${clockText(a.start)}`}
              onClick={onPick && (() => onPick(a))} className={`absolute flex items-center justify-center gap-1 overflow-hidden border-r border-ink/70 text-[11px] text-white ${picked === a.id ? 'z-[1] outline-2 -outline-offset-2 outline-anatomy ring-2 ring-inset ring-ink' : ''}`}
              style={{ left: `${(a.start / DAY) * 100}%`, width: `${(a.duration / DAY) * 100}%`, background: k.colour, top: two && lane ? '53%' : 7, bottom: two && !lane ? '47%' : 0 }}>
              <LifeIcon name={k.icon} className={`size-4 ${a.duration < 45 ? 'max-lg:hidden' : ''}`} />{wide && !two && <span className="truncate max-lg:hidden">{k.name}</span>}
            </Block>
          );
        })}
        {/* Left is only the first position; the clock moves it from then on. */}
        <span ref={head} aria-hidden className="pointer-events-none absolute -inset-y-1 z-[2] w-0.5 bg-select" style={head ? undefined : { left: `${(start / DAY) * 100}%` }} />
      </div>
      {children}
      <div aria-hidden className="flex justify-between text-[11.5px] tabular-nums text-mute">{['00:00', '06:00', '12:00', '18:00', '24:00'].map((h) => <span key={h}>{h}</span>)}</div>
    </div>
  );
}
