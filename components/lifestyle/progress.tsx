'use client';

/** The person's own records, each labelled with where it came from. Gaps stay gaps. */
import { useState } from 'react';
import { today, useJournal, type DayEntry } from '@/lib/journal';
import { savingOff, setSaving } from '@/lib/device-storage';
import { daily, exportAll, readNumber, RECORD_FIELDS, recorded, sleepHours, SOURCES, type RecordField, type Source } from '@/lib/lifestyle/records';
import { parseClock } from '@/lib/lifestyle/sleep';
import { objectiveById, planCounts, planDates } from '@/lib/lifestyle/plan';
import { useLife } from '@/lib/lifestyle/store';
import { EXPERIMENT_CONNECTIONS } from '@/lib/lifestyle/topics';
import { field, goTo, Limits, more, openHash, primary, right, Row, summary, useBrain } from './parts';

const short = (date: string) => new Date(`${date}T12:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const LOOK: Record<Source | 'imported', { border: string; bar: string }> = {
  entered: { border: 'border-solid border-anatomy', bar: '#0a626e' },
  planned: { border: 'border-dashed border-anatomy', bar: 'repeating-linear-gradient(45deg,#8a7a55 0 3px,#fffdf9 3px 6px)' },
  measured: { border: 'border-double border-[3px] border-anatomy', bar: '#b3381a' },
  imported: { border: 'border-dotted border-mute text-mute', bar: '' },
};
const Badge = ({ source }: { source: Source | 'imported' }) => <span className={`inline-block border px-1.5 py-0.5 text-[11.5px] leading-tight ${LOOK[source].border}`}>{SOURCES[source].name}</span>;

export function ProgressView() {
  const { days, experiments, clear, removeDay, removeExperiment } = useJournal();
  const { plan, reset, custom } = useLife();
  const [range, setRange] = useState(14);
  const [editing, setEditing] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [off, setOff] = useState(savingOff);
  useBrain(null);
  const empty = !days.length && !experiments.length && !plan && !custom.length;
  const counts = plan && planCounts(plan);

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(exportAll(days, experiments, plan, new Date().toISOString()), null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuralens-records-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
  function toggle() {
    setSaving(off);
    setOff(!off);
    // Turning saving back on keeps what is on screen now.
    if (off) { useJournal.setState({}); useLife.setState({}); }
  }

  return (
    <article data-dock="right" data-enter aria-label="Your records" className={`${right} space-y-5 lg:left-4 lg:px-[max(1.25rem,calc((100%-52rem)/2))]`}>
      <header>
        <button className="min-h-11 text-[13px] text-accent underline underline-offset-2" onClick={() => goTo('home')}>‹ All of Lifestyle</button>
        <h1 className="font-serif text-[1.9rem] font-light leading-[1.1]">Your records</h1>
        <p className="mt-2 text-[15px] leading-relaxed">What you wrote down, planned or did here. NeuraLens does not turn it into a score, and it cannot tell you how your brain is.</p>
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Where each number comes from">{(Object.keys(SOURCES) as (Source | 'imported')[]).map((s) => <li key={s} title={SOURCES[s].about}><Badge source={s} /></li>)}</ul>
      </header>

      <DayForm key={editing ?? 'new'} date={editing ?? today()} onDone={() => setEditing(null)} />

      <section aria-label="Day by day">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-xl font-light">Day by day</h2>
          <div className="flex gap-1.5" role="group" aria-label="Range">{[7, 14, 30].map((d) => <button key={d} className="chip" aria-pressed={range === d} onClick={() => setRange(d)}>{d} days</button>)}</div>
        </div>
        {days.length ? (
          <>
            <div className="mt-2 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {RECORD_FIELDS.map((f) => <Series key={f.key} label={f.label} unit={f.unit} most={f.key === 'feeling' ? 5 : undefined} average={f.key === 'feeling'} rows={daily(days, (d) => d[f.key], today(), range)} />)}
              <Series label="Time set aside for sleep" unit="h" average rows={daily(days, sleepHours, today(), range)} />
            </div>
            <p className="mt-2 text-[12.5px] text-mute">A mark on the line means nothing was recorded. It is not zero. Two things changing together does not show that one caused the other.</p>
          </>
        ) : <p className="mt-1 text-[14px] text-mute">Nothing recorded yet. That is fine.</p>}
      </section>

      {days.length > 0 && (
        <section aria-label="Recorded days">
          <h2 className="font-serif text-xl font-light">Recorded days</h2>
          <ul className="mt-1">
            {[...days].reverse().slice(0, range).map((d) => (
              <li key={d.date} className="flex flex-wrap items-center justify-between gap-2 border-t border-anatomy/10 py-1.5 text-[13.5px]">
                <span className="min-w-0 flex-1"><strong className="font-medium">{short(d.date)}</strong> <span className="text-mute">{describe(d)}</span></span>
                <span className="flex gap-1.5"><button className="chip" aria-label={`Edit ${short(d.date)}`} onClick={() => setEditing(d.date)}>Edit</button><button className="chip" aria-label={`Delete ${short(d.date)}`} onClick={() => removeDay(d.date)}>Delete</button></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Your plan">
        <h2 className="flex items-center gap-2 font-serif text-xl font-light">Your plan <Badge source="planned" /></h2>
        {plan && counts ? (
          <>
            <p className="mt-1 text-[14px]">{objectiveById(plan.objective).name}: {plan.items.length} {plan.items.length === 1 ? 'activity' : 'activities'} over {plan.days} days, from {short(plan.start)} to {short(planDates(plan).at(-1)!)}.</p>
            <p className="text-[14px]">{counts.done + counts.changed} marked as done, {counts.skipped} skipped, on {counts.daysRecorded} days. <Badge source="entered" /></p>
            <button className="chip mt-1.5" onClick={() => goTo('plan')}>Open the plan ›</button>
          </>
        ) : <button className="chip mt-1.5" onClick={() => goTo('plan')}>Make a plan ›</button>}
      </section>

      <section aria-label="Experiment history">
        <h2 className="flex items-center gap-2 font-serif text-xl font-light">Activities done here <Badge source="measured" /></h2>
        {experiments.length ? (
          <ul className="mt-1">
            {[...experiments].reverse().slice(0, 30).map((e) => (
              <li key={e.at} className="flex items-center justify-between gap-2 border-t border-anatomy/10 py-1.5 text-[13.5px]">
                <span><strong className="font-medium capitalize">{e.experiment}</strong> <span className="text-mute">{new Date(e.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span><span className="block">{e.stats.map(([k, v]) => `${k}: ${v}`).join(' · ')}</span></span>
                <button className="chip" aria-label={`Delete ${e.experiment}`} onClick={() => removeExperiment(e.at)}>Delete</button>
              </li>
            ))}
          </ul>
        ) : <p className="mt-1 text-[14px] text-mute">Nothing saved. After an experiment, choose to save its result.</p>}
        <p className="mt-1 text-[12.5px] text-mute">Results change with practice, tiredness, the device and where you are. They do not show what your sleep, food or movement did.</p>
        <details className={more}>
          <summary className={summary}>Experiments linked to everyday life</summary>
          <ul className="pb-1">{EXPERIMENT_CONNECTIONS.map((c) => <li key={c.experiment} className="border-t border-anatomy/10 py-1.5 text-[13.5px]"><button className="chip capitalize" onClick={() => openHash(`#/experiments/${c.experiment}`)}>{c.experiment} ›</button><span className="mt-1 block">{c.why} {c.limit}</span></li>)}</ul>
        </details>
      </section>

      <section aria-label="Your data" className="space-y-1.5 border-t border-anatomy/20 pt-3">
        <h2 className="font-serif text-xl font-light">Your data</h2>
        <button role="switch" aria-checked={!off} onClick={toggle} className="flex min-h-12 w-full items-center justify-between border border-anatomy/20 px-3 text-left text-[14px]">
          <span>Save on this device</span><span className="font-serif italic">{off ? 'off' : 'on'}</span>
        </button>
        <p className="text-[13px] leading-relaxed text-mute">{off ? 'Nothing is saved. What you see here goes away when you close or reload the page.' : 'Kept in this browser only and never uploaded. Turning this off erases what is saved. Other people who use this browser can see it.'}</p>
        <div className="grid grid-cols-2 gap-1.5">
          <button className="chip" disabled={empty} onClick={download}>Export as a file</button>
          <button className="chip" disabled={empty} onBlur={() => setConfirming(false)} onClick={() => { if (confirming) { clear(); reset(); setEditing(null); } setConfirming(!confirming); }}>{confirming ? 'Click again to delete all' : 'Delete everything'}</button>
        </div>
      </section>
      <Limits items={['These records are for you. They cannot diagnose anything.', 'You do not need to record anything to use NeuraLens.']} />
    </article>
  );
}

function describe(d: DayEntry) {
  const parts = RECORD_FIELDS.filter((f) => d[f.key] !== undefined).map((f) => `${f.label.split(',')[0].toLowerCase()} ${d[f.key]}${f.unit && ` ${f.unit}`}`);
  const sleep = sleepHours(d);
  if (sleep !== undefined) parts.push(`bed ${d.bedtime}, up ${d.wakeTime}`);
  if (d.note) parts.push('a note');
  return parts.join(' · ') || 'from your journal';
}

function Series({ label, unit, rows, most, average }: { label: string; unit: string; rows: { date: string; value: number | null }[]; most?: number; average?: boolean }) {
  const { days, total } = recorded(rows);
  if (!days) return null;
  const top = most ?? Math.max(1, ...rows.map((r) => r.value ?? 0));
  const u = unit && ` ${unit}`;
  const tidy = (n: number) => String(Math.round(n * 10) / 10);
  return (
    <figure>
      <figcaption className="flex items-end justify-between gap-2 text-[13px]"><span className="font-medium">{label}</span><Badge source="entered" /></figcaption>
      <div role="img" aria-label={`${label}: ${rows.map((r) => `${short(r.date)} ${r.value === null ? 'not recorded' : r.value + u}`).join(', ')}`} className="mt-1 flex h-16 items-end gap-0.5 border-b border-anatomy/30">
        {rows.map((r) => r.value === null
          ? <span key={r.date} title={`${short(r.date)}: not recorded`} className="relative h-full flex-1"><span className="absolute inset-x-0 bottom-0 mx-auto h-1.5 w-px bg-anatomy/50" /></span>
          : <span key={r.date} title={`${short(r.date)}: ${tidy(r.value)}${u}`} className="flex-1" style={{ height: `${Math.max(3, (r.value / top) * 100)}%`, background: LOOK.entered.bar }} />)}
      </div>
      <p className="mt-0.5 text-[12.5px] text-mute">{average ? `Average ${tidy(total / days)}${u}` : `${tidy(total)}${u} in total`}, over {days} recorded {days === 1 ? 'day' : 'days'} of {rows.length}.</p>
    </figure>
  );
}

function DayForm({ date: first, onDone }: { date: string; onDone: () => void }) {
  const { days, replaceDay, removeDay } = useJournal();
  const [date, setDate] = useState(first);
  const load = (d: string) => { const e = days.find((x) => x.date === d); return Object.fromEntries([...RECORD_FIELDS.map((f) => [f.key, e?.[f.key]?.toString() ?? '']), ['bedtime', e?.bedtime ?? ''], ['wakeTime', e?.wakeTime ?? ''], ['note', e?.note ?? '']]) as Record<string, string>; };
  const [draft, setDraft] = useState(() => load(first));
  const [message, setMessage] = useState('');
  // A day starts empty of questions: the person picks what they want to note.
  const filled = (d: Record<string, string>) => [...RECORD_FIELDS.map((f) => f.key as string), 'sleep', 'note'].filter((k) => (k === 'sleep' ? d.bedtime || d.wakeTime : d[k]));
  const [asked, setAsked] = useState<string[]>(() => filled(load(first)));
  const plan = useLife((s) => s.plan);
  const suggested = plan ? objectiveById(plan.objective).category : null;
  const choices: [string, string][] = [...RECORD_FIELDS.map((f) => [f.key, f.label.split(',')[0]] as [string, string]), ['sleep', 'Bed and wake times'], ['note', 'A note in your own words']];
  // What the person's plan is about comes first.
  const first3 = { move: ['moveMinutes', 'moveSessions'], sleep: ['sleep'], focus: ['scrollMinutes', 'breaks'], learn: ['studySessions', 'learning'], relax: ['breaks'], drink: ['drinks'], connect: ['feeling'], eat: ['note'] }[suggested ?? 'move'] ?? [];
  const ordered = plan ? [...choices].sort((a, b) => Number(first3.includes(b[0])) - Number(first3.includes(a[0]))) : choices;
  const bad = RECORD_FIELDS.filter((f) => draft[f.key].trim() && readNumber(f, draft[f.key]) === undefined);
  const dateOk = !!date && date <= today();
  const change = (key: string, value: string) => { setDraft({ ...draft, [key]: value }); setMessage(''); };
  const input = (f: RecordField) => <Row key={f.key} label={`${f.label}${f.unit && ` (${f.unit})`}`}><input type="number" inputMode="decimal" min={f.min} max={f.max} step={f.step === 5 ? 1 : f.step} aria-invalid={bad.includes(f)} value={draft[f.key]} onChange={(e) => change(f.key, e.target.value)} className={`${field} w-24 text-right`} /></Row>;

  function save() {
    if (bad.length || !dateOk) return;
    const before = days.find((d) => d.date === date);
    const next: DayEntry = { ...before, date };
    for (const f of RECORD_FIELDS) next[f.key] = readNumber(f, draft[f.key]);
    next.bedtime = parseClock(draft.bedtime) === null ? undefined : draft.bedtime;
    next.wakeTime = parseClock(draft.wakeTime) === null ? undefined : draft.wakeTime;
    next.note = draft.note.trim().slice(0, 500) || undefined;
    const kept = Object.entries(next).some(([k, v]) => k !== 'date' && v !== undefined);
    if (kept) replaceDay(next);
    else if (before) removeDay(date);
    setMessage(kept ? `Saved for ${short(date)}.` : 'Nothing to save yet.');
    if (kept) onDone();
  }
  return (
    <form noValidate aria-label="Record a day" className="border border-anatomy/20 p-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <h2 className="font-serif text-xl font-light">Record a day <span className="text-[13px] text-mute">Fill in only what you want.</span></h2>
      <Row label="Date"><input type="date" max={today()} value={date} className={field} onChange={(e) => { setDate(e.target.value); setDraft(load(e.target.value)); setAsked(filled(load(e.target.value))); setMessage(''); }} /></Row>
      <fieldset className="border-t border-anatomy/10 pt-2">
        <legend className="text-[14px] font-medium">What would you like to record{date === today() ? ' today' : ''}?</legend>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {ordered.map(([key, label]) => (
            <button type="button" key={key} className="chip" aria-pressed={asked.includes(key)} onClick={() => setAsked(asked.includes(key) ? asked.filter((k) => k !== key) : [...asked, key])}>{label}</button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-x-6 sm:grid-cols-2">
        {RECORD_FIELDS.filter((f) => asked.includes(f.key)).map(input)}
        {asked.includes('sleep') && (
          <>
            <Row label="Went to bed"><input type="time" className={field} value={draft.bedtime} onChange={(e) => change('bedtime', e.target.value)} /></Row>
            <Row label="Got up"><input type="time" className={field} value={draft.wakeTime} onChange={(e) => change('wakeTime', e.target.value)} /></Row>
          </>
        )}
      </div>
      {asked.includes('note') && <label className="block border-t border-anatomy/10 pt-2 text-[14px]">In your own words<textarea rows={2} maxLength={500} value={draft.note} onChange={(e) => change('note', e.target.value)} className={`${field} mt-1 w-full py-2`} /></label>}
      {bad.length > 0 && <p role="alert" className="mt-1 text-[13px] text-select">Check: {bad.map((f) => `${f.label.toLowerCase()} (${f.min} to ${f.max})`).join(', ')}.</p>}
      {!dateOk && <p role="alert" className="mt-1 text-[13px] text-select">Choose today or an earlier day.</p>}
      <button className={`${primary} mt-2`} disabled={bad.length > 0 || !dateOk || (!asked.length && !days.some((d) => d.date === date))}>Save this day</button>
      <p role="status" className="mt-1 text-[13px]">{message}</p>
    </form>
  );
}
