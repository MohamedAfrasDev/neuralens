'use client';

/** An optional record kept in this browser. It shows only what was entered or measured here. */
import { useState } from 'react';
import { AccountPanel } from './account-panel';
import { useLab } from '@/lib/store';
import { today, useJournal, type DayEntry } from '@/lib/journal';

const FIELDS = [
  { key: 'scrollMinutes', label: 'Scrolling', unit: 'min', min: 0, max: 1440, step: 5 },
  { key: 'sleepHours', label: 'Sleep', unit: 'h', min: 0, max: 24, step: 0.5 },
  { key: 'focusSessions', label: 'Uninterrupted work sessions', unit: '', min: 0, max: 50, step: 1 },
  { key: 'focus', label: 'Perceived focus, 1 to 5', unit: '', min: 1, max: 5, step: 1 },
] as const;

function Trend({ days, field }: { days: DayEntry[]; field: (typeof FIELDS)[number] }) {
  const points = days.filter((d) => d[field.key] !== undefined).slice(-30);
  if (!points.length) return null;
  const top = Math.max(...points.map((d) => d[field.key]!), 1);
  return (
    <div>
      <p className="text-[11.5px] text-mute">{field.label}</p>
      <div
        role="img"
        aria-label={`${field.label}: ${points.map((d) => `${d.date} ${d[field.key]}${field.unit}`).join(', ')}`}
        className="flex h-14 items-end gap-0.5 border-b border-anatomy/20"
      >
        {points.map((d) => (
          <span key={d.date} title={`${d.date}: ${d[field.key]} ${field.unit}`} className="max-w-8 flex-1 rounded-t-sm bg-accent" style={{ height: `${(d[field.key]! / top) * 100}%` }} />
        ))}
      </div>
    </div>
  );
}

export function JournalView() {
  const { days, experiments, saveDay, removeDay, removeExperiment, clear } = useJournal();
  const [date, setDate] = useState(today());
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const empty = !days.length && !experiments.length;

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ days, experiments }, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `neuro-journal-${today()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <aside data-dock="right" className="rv-right glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(520px,52vw)] lg:overflow-y-auto">
      <h2 data-enter className="eyebrow">Personal journal · Guest</h2>
      <p data-enter className="mt-2 text-[12.5px] leading-relaxed text-mute">
        Optional and private. Journal entries and experiment results stay in this browser and are never uploaded. Clearing your
        browser data removes them.
      </p>

      <AccountPanel />

      <form
        data-enter
        className="mt-4 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          const entry: DayEntry = { date };
          for (const f of FIELDS) {
            const value = Number(draft[f.key]);
            if (draft[f.key] && Number.isFinite(value)) entry[f.key] = value;
          }
          if (draft.note?.trim()) entry.note = draft.note.trim().slice(0, 500);
          if (Object.keys(entry).length > 1) saveDay(entry);
          setDraft({});
        }}
      >
        <label className="flex items-center justify-between gap-3 text-[12.5px]">
          Date
          <input type="date" required max={today()} value={date} onChange={(e) => setDate(e.target.value)} className="rounded-md border border-anatomy/15 px-2 py-1" />
        </label>
        {FIELDS.map((f) => (
          <label key={f.key} className="flex items-center justify-between gap-3 text-[12.5px]">
            <span>
              {f.label}
              {f.unit && ` (${f.unit})`}
            </span>
            <input type="number" min={f.min} max={f.max} step={f.step} value={draft[f.key] ?? ''} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} className="w-24 rounded-md border border-anatomy/15 px-2 py-1 text-right" />
          </label>
        ))}
        <label className="block text-[12.5px]">
          Observation (optional)
          <textarea rows={2} maxLength={500} value={draft.note ?? ''} onChange={(e) => setDraft({ ...draft, note: e.target.value })} className="mt-1 w-full rounded-md border border-anatomy/15 px-2 py-1" />
        </label>
        <button type="submit" className="w-full bg-anatomy py-2 text-[13px] font-medium text-ink">
          Save day
        </button>
      </form>

      <button className="chip mt-2 w-full" onClick={() => useLab.getState().set({ module: 'lifestyle', lifePage: 'progress', lifeTopic: null })}>
        Record movement, sleep times and more
      </button>

      <h3 className="eyebrow mb-2 mt-6">Your trends</h3>
      {days.length ? (
        <div className="space-y-3">
          {FIELDS.map((f) => (
            <Trend key={f.key} days={days} field={f} />
          ))}
          <p className="text-[11.5px] text-mute">Two things rising or falling together does not show that one caused the other.</p>
        </div>
      ) : (
        <p className="text-[12.5px] text-mute">Nothing recorded yet.</p>
      )}

      {days.length > 0 && (
        <>
          <h3 className="eyebrow mb-2 mt-6">Your days</h3>
          <ul className="space-y-1 text-[12.5px]">
            {[...days].reverse().slice(0, 30).map((d) => (
              <li key={d.date} className="flex items-start gap-2 border-b border-anatomy/10 pb-1">
                <span className="min-w-0 flex-1 break-words py-2">
                  <span className="text-mute">{d.date}</span>{' '}
                  {[...FIELDS.filter((f) => d[f.key] !== undefined).map((f) => `${f.label} ${d[f.key]}${f.unit ? ` ${f.unit}` : ''}`), d.note].filter(Boolean).join(' · ') || 'More is in your lifestyle records'}
                </span>
                <button className="min-h-11 shrink-0 px-2 underline" aria-label={`Edit ${d.date}`} onClick={() => { setDate(d.date); setDraft(Object.fromEntries([...FIELDS.map((f) => [f.key, d[f.key]?.toString() ?? '']), ['note', d.note ?? '']])); }}>
                  Edit
                </button>
                <button className="min-h-11 shrink-0 px-2 underline" aria-label={`Delete ${d.date}`} onClick={() => removeDay(d.date)}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-[11.5px] text-mute">Edit puts a day back in the form above. Saving replaces what you change.</p>
        </>
      )}

      <h3 className="eyebrow mb-2 mt-6">Saved experiment results</h3>
      {experiments.length ? (
        <ul className="space-y-1.5 text-[12px]">
          {[...experiments].reverse().slice(0, 20).map((e) => (
            <li key={e.at} className="border-b border-anatomy/10 pb-1.5">
              <span className="font-medium capitalize">{e.experiment}</span> <span className="text-mute">{new Date(e.at).toLocaleString()}</span>
              <span className="block text-mute">{e.stats.map(([k, v]) => `${k}: ${v}`).join(' · ')}</span>
              <a className="mr-4 inline-flex min-h-11 items-center text-accent underline" href={`#/experiments/${e.experiment}`}>Open the lesson</a>
              <button className="min-h-11 underline" aria-label={`Delete ${e.experiment} result`} onClick={() => removeExperiment(e.at)}>Delete</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[12.5px] text-mute">None saved. Use the button on a results screen.</p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <button className="chip" disabled={empty} onClick={download}>
          Export as JSON
        </button>
        <button
          className="chip"
          disabled={empty}
          onClick={() => {
            if (confirming) clear();
            setConfirming(!confirming);
          }}
          onBlur={() => setConfirming(false)}
        >
          {confirming ? 'Click again to delete everything' : 'Delete all'}
        </button>
      </div>
    </aside>
  );
}
