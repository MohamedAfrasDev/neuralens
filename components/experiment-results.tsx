'use client';

/** What one attempt measured. Every number on this screen came from the person's own responses. */
import { useState } from 'react';
import { useLab } from '@/lib/store';
import type { ExperimentId, Outcome } from '@/lib/experiment-guides';
import { useJournal } from '@/lib/journal';
import { connectionFor, TOPICS } from '@/lib/lifestyle/topics';
import { primary } from './experiment-tasks';

const heading = 'eyebrow mb-1.5 mt-5';
const body = 'text-[13.5px] leading-relaxed';
const BIN = 100;

/** Response times of correct trials in 100 ms bins, one row per condition on a shared scale. */
function Distribution({ conditions }: { conditions: NonNullable<Outcome['conditions']> }) {
  const all = conditions.flatMap((c) => c.times);
  if (!all.length) return null;
  const low = Math.floor(Math.min(...all) / BIN);
  const high = Math.min(Math.floor(Math.max(...all) / BIN), low + 24);
  const bins = conditions.map((c) =>
    Array.from({ length: high - low + 1 }, (_, i) => c.times.filter((t) => Math.min(Math.floor(t / BIN), high) === low + i).length),
  );
  const tallest = Math.max(1, ...bins.flat());
  return (
    <>
      <h4 className={heading}>Spread of response times</h4>
      {conditions.map((c, row) => (
        <div key={c.label} className="mt-2">
          <p className="text-[11.5px] text-mute">{c.label}</p>
          <div
            role="img"
            aria-label={`${c.label}: ${bins[row].map((n, i) => (n ? `${n} between ${(low + i) * BIN} and ${(low + i + 1) * BIN} ms` : '')).filter(Boolean).join(', ')}`}
            className="flex h-10 items-end gap-0.5 border-b border-anatomy/20"
          >
            {bins[row].map((n, i) => (
              <span key={i} title={`${(low + i) * BIN}–${(low + i + 1) * BIN} ms: ${n}`} className="max-w-8 flex-1 rounded-t-sm bg-accent" style={{ height: `${(n / tallest) * 100}%` }} />
            ))}
          </div>
        </div>
      ))}
      <p className="mt-1 flex justify-between text-[11px] tabular-nums text-mute">
        <span>{low * BIN} ms</span>
        <span>{(high + 1) * BIN} ms or more</span>
      </p>
    </>
  );
}

/** Median time and error share for each condition, side by side on one scale each. */
function Comparison({ conditions }: { conditions: NonNullable<Outcome['conditions']> }) {
  const slowest = Math.max(1, ...conditions.map((c) => c.median ?? 0));
  const rows = [
    { title: 'Median response time', value: (c: (typeof conditions)[number]) => c.median, max: slowest, text: (v: number) => `${Math.round(v)} ms`, colour: 'bg-accent' },
    { title: 'Errors, share of valid trials', value: (c: (typeof conditions)[number]) => (c.accuracy === null ? null : 1 - c.accuracy), max: 1, text: (v: number) => `${Math.round(v * 100)}%`, colour: 'bg-select' },
  ];
  return rows.map((row) => (
    <div key={row.title}>
      <h4 className={heading}>{row.title}</h4>
      {conditions.map((c) => {
        const value = row.value(c);
        return (
          <div key={c.label} className="mt-1 grid grid-cols-[9rem_1fr_3.5rem] items-center gap-2 text-[11.5px]">
            <span className="truncate text-mute">{c.label}</span>
            <span className="h-3 rounded-sm bg-anatomy/5">
              <span className={`block h-full rounded-sm ${row.colour}`} style={{ width: `${((value ?? 0) / row.max) * 100}%` }} />
            </span>
            <span className="text-right tabular-nums">{value === null ? '–' : row.text(value)}</span>
          </div>
        );
      })}
    </div>
  ));
}

/** Every main trial in the order it happened. */
function TrialPlot({ trials }: { trials: NonNullable<Outcome['trials']> }) {
  const timed = trials.filter((t) => t.ms !== null && !t.excluded);
  if (!timed.length) return null;
  const top = Math.max(...timed.map((t) => t.ms!));
  const colour = (condition: string) => (condition === 'Switch' || condition === 'Conflicting' || condition === 'After interruption' ? '#b3381a' : '#0a626e');
  return (
    <div>
      <h4 className={heading}>Trial by trial</h4>
      <svg viewBox="0 0 320 90" className="w-full" role="img" aria-label={`${timed.length} response times, the slowest ${top} milliseconds. The table below lists them.`}>
        <line x1="0" x2="320" y1="84" y2="84" stroke="#181a33" strokeOpacity="0.2" />
        {trials.map((t, i) => {
          if (t.ms === null || t.excluded) return null;
          const x = 5 + (i / Math.max(1, trials.length - 1)) * 310;
          const y = 82 - (t.ms / top) * 72;
          return t.correct ? (
            <circle key={i} cx={x} cy={y} r="2.6" fill={colour(t.condition)}>
              <title>{`${t.condition}: ${t.ms} ms`}</title>
            </circle>
          ) : (
            <path key={i} d={`M${x - 3} ${y - 3}l6 6m0-6l-6 6`} stroke="#b3261e" strokeWidth="1.5">
              <title>{`${t.condition}: ${t.ms} ms, error`}</title>
            </path>
          );
        })}
        <text x="0" y="8" fontSize="8" fill="#4b4860">{`${top} ms`}</text>
      </svg>
      <p className="text-[11px] text-mute">Dots are correct answers (amber: switch or harder condition; teal: others). Red crosses are errors.</p>
    </div>
  );
}

/** What this task has to do with everyday life, and what earlier saved runs can and cannot show. */
function Everyday({ id }: { id: ExperimentId }) {
  const link = connectionFor(id);
  const earlier = useJournal((s) => s.experiments).filter((e) => e.experiment === id && e.value);
  if (!link) return null;
  return (
    <section aria-label="In everyday life" className="mt-3 border-t border-anatomy/20 pt-2">
      <h4 className={heading}>In everyday life</h4>
      <p className={body}>{link.why} {link.limit}</p>
      <button className="chip mt-1.5 w-full" onClick={() => useLab.getState().set({ module: 'lifestyle', lifePage: link.category, lifeTopic: link.topic })}>
        {TOPICS.find((t) => t.category === link.category && t.id === link.topic)?.name} in the Lifestyle Lab ›
      </button>
      <a className="mt-1 flex min-h-11 items-center text-[13px] text-accent underline" href="#/lifestyle/plan">Choose something small to try, and add it to your plan</a>
      {earlier.length > 0 && (
        <p className="mt-2 text-[12.5px] leading-relaxed">
          Your saved runs: {earlier.slice(-5).map((e) => `${Math.round(e.value!.ms)} ms`).join(', ')}. Runs differ because of practice, tiredness, your device and what is around you. They cannot show what your sleep or habits did.
        </p>
      )}
    </section>
  );
}

export function Results({ id, outcome, restart, next, save }: { id: ExperimentId; outcome: Outcome; restart: () => void; next: () => void; save: () => void }) {
  const [saved, setSaved] = useState(false);
  const science = useLab((s) => s.science);
  const longest = Math.max(...(outcome.rounds?.map((r) => r.ms) ?? [1]));
  const colour = { plain: 'bg-accent', hard: 'bg-select', wrong: 'bg-anatomy/25' };
  const trials = outcome.conditions ? undefined : outcome.rounds?.length;
  return (
    <div role="status">
      <h4 className={heading}>Measured in this attempt</h4>
      <div className="border-y border-anatomy/25 py-4 text-center">
        <p className="text-[12px] text-mute">{outcome.stats[0][0]}</p>
        <p className="font-serif text-4xl tabular-nums">{outcome.stats[0][1]}</p>
      </div>
      <p className={`mt-3 ${body}`}>{outcome.summary}</p>
      {outcome.cautions?.map((c) => (
        <p key={c} className="mt-1.5 border-t border-select/50 pt-2 text-select text-[12px] leading-relaxed">
          {c}
        </p>
      ))}
      <button className={primary} onClick={next}>
        Explore the brain behind this task
      </button>
      <dl className="mt-3 grid grid-cols-2 gap-1.5">
        {outcome.stats.slice(1).map(([label, value]) => (
          <div key={label} className="border-t border-anatomy/15 pt-2">
            <dt className="text-[11.5px] text-mute">{label}</dt>
            <dd className="font-serif text-2xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {outcome.conditions && <Comparison conditions={outcome.conditions} />}
      {outcome.trials && <TrialPlot trials={outcome.trials} />}
      {trials !== undefined && <p className="mt-1 text-[12px] text-mute">{trials} trials completed.</p>}

      <Everyday id={id} />

      <details open={science || undefined} className="mt-3 border-t border-anatomy/10">
        <summary className="flex min-h-11 cursor-pointer select-none items-center text-[13px] font-medium text-accent">See every number</summary>
      {outcome.conditions && (
        <>
          <h4 className={heading}>By condition</h4>
          <table className="w-full text-[12px] tabular-nums">
            <thead className="text-left text-mute">
              <tr>
                <th className="py-1 font-normal">Condition</th>
                <th className="font-normal">Median</th>
                <th className="font-normal">Accuracy</th>
                <th className="font-normal">Trials</th>
                <th className="font-normal">Errors</th>
                <th className="font-normal" title="Width of the middle half of correct response times">Spread</th>
              </tr>
            </thead>
            <tbody>
              {outcome.conditions.map((c) => (
                <tr key={c.label} className="border-t border-anatomy/10">
                  <th scope="row" className="py-1.5 pr-2 text-left font-normal">{c.label}</th>
                  <td>{c.median === null ? '–' : `${Math.round(c.median)} ms`}</td>
                  <td>{c.accuracy === null ? '–' : `${Math.round(c.accuracy * 100)}%`}</td>
                  <td>{c.valid}</td>
                  <td>{c.errors}</td>
                  <td>{c.spread === null ? '–' : `${Math.round(c.spread)} ms`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-1.5 text-[11.5px] text-mute">Medians and spread (middle half) use correct answers only.</p>
          <Distribution conditions={outcome.conditions.slice(0, 2)} />
        </>
      )}

      {outcome.rounds && (
        <>
          <h4 className={heading}>Each round</h4>
          <div
            role="img"
            aria-label={`Response times by round in milliseconds: ${outcome.rounds.map((r) => `${Math.round(r.ms)}${r.kind === 'wrong' ? ' (wrong)' : ''}`).join(', ')}`}
            className="flex h-24 items-end gap-0.5 border-b border-anatomy/20"
          >
            {outcome.rounds.map((r, i) => (
              <span
                key={i}
                title={`Round ${i + 1}: ${Math.round(r.ms)} ms${r.kind === 'wrong' ? ', wrong' : ''}`}
                className={`max-w-8 flex-1 rounded-t-sm ${colour[r.kind]}`}
                style={{ height: `${Math.max(3, (r.ms / longest) * 100)}%` }}
              />
            ))}
          </div>
          <p className="mt-1.5 text-[11.5px] text-mute">
            Taller is slower; the tallest is {Math.round(longest)} ms.
            {outcome.hardLabel && ` Teal: other rounds. Amber: ${outcome.hardLabel.toLowerCase()}. Grey: wrong answer.`}
          </p>
        </>
      )}
      {outcome.excluded && <p className="mt-2 text-[11.5px] text-mute">{outcome.excluded}</p>}
      {outcome.trials && (
        <details className="mt-3 text-[12px]">
          <summary className="cursor-pointer select-none text-accent">Every trial ({outcome.trials.length})</summary>
          <div className="scroll-thin mt-1.5 max-h-52 overflow-y-auto">
            <table className="w-full tabular-nums">
              <thead className="text-left text-mute">
                <tr>
                  <th className="font-normal">#</th>
                  <th className="font-normal">Condition</th>
                  <th className="font-normal">Time</th>
                  <th className="font-normal">Answer</th>
                </tr>
              </thead>
              <tbody>
                {outcome.trials.map((t, i) => (
                  <tr key={i} className="border-t border-anatomy/10">
                    <td>{i + 1}</td>
                    <td>{t.condition}</td>
                    <td>{t.ms === null ? '–' : `${t.ms} ms`}</td>
                    <td>{t.excluded ? `Left out (${t.excluded})` : t.correct ? 'Correct' : 'Error'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      </details>
      <p className="mt-3 text-[11.5px] leading-relaxed text-mute">
        {outcome.note} Times are estimated from the frame the browser prepared, not the moment your screen lit, and your screen and input device. Compare only your own runs on the same machine; these are not clinical norms.
      </p>
      <button
        className="chip mt-3 w-full"
        disabled={saved}
        onClick={() => {
          save();
          setSaved(true);
        }}
      >
        {saved ? 'Saved to your journal' : 'Save to my journal (this browser only)'}
      </button>
      <div className="flex gap-2">
        <button className="chip mt-3 px-4" onClick={restart}>
          Try again
        </button>
      </div>
    </div>
  );
}
