'use client';

/** Sleep as things to turn and slide: a night of stages, the daily clock, memory and two sleep routines. */
import { useEffect, useState } from 'react';
import { duration } from '@/lib/compare';
import { CLOCK_PARTS, clockPart, clockText, describeSleep, NIGHT, NIGHT_LENGTH, parseClock, schematicWave, SLEEP_BY_AGE, stageAt, STAGES, type SleepRoutine, type Stage } from '@/lib/lifestyle/sleep';
import { useLab } from '@/lib/store';
import { Icon } from '../icons';
import { ClaimNote } from '../scenario-parts';
import { field, Row } from './parts';

const COLOUR: Record<Stage, string> = { wake: '#b7ac98', rem: '#b3381a', n1: '#a9b8bd', n2: '#5f8490', n3: '#0a626e' };
const ORDER = Object.keys(STAGES) as Stage[];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function SleepStages() {
  const science = useLab((s) => s.science);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const stage = stageAt(at);
  const info = STAGES[stage];
  const index = NIGHT.findIndex((s) => at < s.end);
  useEffect(() => {
    if (!playing) return;
    // With reduced motion it steps from stage to stage and does not slide.
    const still = reduced();
    const timer = setInterval(() => setAt((m) => {
      const next = still ? (NIGHT.find((s) => s.start > m)?.start ?? NIGHT_LENGTH - 1) : m + 3;
      if (next >= NIGHT_LENGTH - 1) setPlaying(false);
      return Math.min(NIGHT_LENGTH - 1, next);
    }), still ? 2500 : 120);
    return () => clearInterval(timer);
  }, [playing]);
  const x = (m: number) => 62 + (m / NIGHT_LENGTH) * 254;
  const y = (s: Stage) => 14 + STAGES[s].level * 23;
  const jump = (to: number) => { setPlaying(false); setAt(NIGHT[Math.max(0, Math.min(NIGHT.length - 1, to))].start); };
  return (
    <div className="space-y-2">
      <figure className="border border-anatomy/20 p-2">
        <figcaption className="text-[12.5px] text-mute">A representative educational example. Not anyone’s recorded night.</figcaption>
        <svg viewBox="0 0 320 126" className="mt-1 w-full" role="img" aria-label="Example night. Deep sleep is longer early on, and dream-rich sleep is longer towards morning.">
          {ORDER.map((s) => <text key={s} x="58" y={y(s) + 7} textAnchor="end" fontSize="9.5" fill="#181a33">{science ? STAGES[s].name.replace('NREM stage', 'NREM') : STAGES[s].plain.replace(' sleep', '')}</text>)}
          {ORDER.map((s) => <line key={s} x1="62" x2="316" y1={y(s) + 5} y2={y(s) + 5} stroke="#181a33" strokeOpacity="0.1" />)}
          {NIGHT.map((s, i) => (
            <g key={s.start}>
              {i > 0 && <line x1={x(s.start)} x2={x(s.start)} y1={y(NIGHT[i - 1].stage) + 5} y2={y(s.stage) + 5} stroke="#181a33" strokeOpacity="0.35" strokeWidth="0.8" />}
              <rect x={x(s.start)} y={y(s.stage)} width={x(s.end) - x(s.start)} height="10" fill={COLOUR[s.stage]} />
            </g>
          ))}
          <line x1={x(at)} x2={x(at)} y1="6" y2="118" stroke="#181a33" strokeWidth="1.5" />
        </svg>
      </figure>
      <input type="range" className="h-11 w-full" aria-label="Time through the example night" aria-valuetext={`${duration(at)} after going to bed, ${info.plain}`} min={0} max={NIGHT_LENGTH - 1} value={at} onChange={(e) => { setPlaying(false); setAt(Number(e.target.value)); }} />
      <div className="flex items-center justify-center gap-1.5">
        <button className="chip" onClick={() => jump(index - 1)} disabled={index <= 0}>‹ Stage</button>
        <button className="grid size-11 place-items-center bg-anatomy text-ink" aria-label={playing ? 'Pause the night' : 'Play the night'} onClick={() => { if (at >= NIGHT_LENGTH - 1) setAt(0); setPlaying(!playing); }}>
          <Icon name={playing ? 'pause' : 'play'} className="size-4" />
        </button>
        <button className="chip" onClick={() => jump(index + 1)} disabled={index >= NIGHT.length - 1}>Stage ›</button>
      </div>
      <div className="border-t border-anatomy/15 pt-2" aria-live={playing ? 'off' : 'polite'}>
        <p className="text-[12.5px] tabular-nums text-mute">{duration(at)} after going to bed</p>
        <h2 className="font-serif text-xl font-light">{info.plain}</h2>
        <p className="text-[14.5px] leading-relaxed">{info.simple}</p>
        {science && <p className="mt-1 text-[13px] text-mute">{info.name}. {info.science}</p>}
        <figure className="mt-2">
          <svg viewBox="0 0 300 50" className="w-full border-y border-anatomy/15" role="img" aria-label={`Schematic brain-wave drawing for ${info.plain.toLowerCase()}`}>
            <path d={schematicWave(stage)} fill="none" stroke="#0a626e" strokeWidth="1.3" />
          </svg>
          <figcaption className="text-[12.5px]">Schematic example — not a recording.</figcaption>
        </figure>
      </div>
      <ClaimNote id="sleep-stages" />
    </div>
  );
}

export function DailyClock() {
  const science = useLab((s) => s.science);
  const [at, setAt] = useState(450);
  const part = clockPart(at);
  const point = (m: number, r: number) => { const a = (m / 1440) * Math.PI * 2 - Math.PI; return [100 + r * Math.cos(a + Math.PI / 2), 100 + r * Math.sin(a + Math.PI / 2)]; };
  const arc = (from: number, to: number, r: number) => { const [x1, y1] = point(from, r), [x2, y2] = point(to, r); return `M${x1} ${y1} A${r} ${r} 0 ${to - from > 720 ? 1 : 0} 1 ${x2} ${y2}`; };
  const FILL = ['#d9a441', '#e8d9ae', '#a8683a', '#5d6785'];
  const [hx, hy] = point(at, 58);
  return (
    <div className="space-y-2">
      <figure>
        <svg viewBox="0 -4 200 212" className="mx-auto w-full max-w-64" role="img" aria-label={`A 24-hour circle with midnight at the top and noon at the bottom. The hand is at ${clockText(at)}, ${part.name.toLowerCase()}.`}>
          {CLOCK_PARTS.map((p, i) => <path key={p.name} d={arc(p.from + 6, p.to - 6, 80)} stroke={FILL[i]} strokeWidth={p === part ? 20 : 11} fill="none" />)}
          {[0, 360, 720, 1080].map((m) => { const [x, y] = point(m, 97); return <text key={m} x={x} y={y + 3} textAnchor="middle" fontSize="9" fill="#181a33">{m / 60}</text>; })}
          <line x1="100" y1="100" x2={hx} y2={hy} stroke="#181a33" strokeWidth="2" /><circle cx="100" cy="100" r="3" />
          <text x="100" y="130" textAnchor="middle" fontSize="15" fill="#181a33" fontFamily="var(--font-serif)">{clockText(at)}</text>
        </svg>
        <figcaption className="text-center text-[12.5px] text-mute">A conceptual day with a simple light pattern. No hormone is measured or estimated.</figcaption>
      </figure>
      <input type="range" className="h-11 w-full" aria-label="Time of day" aria-valuetext={`${clockText(at)}, ${part.name}`} min={0} max={1439} step={15} value={at} onChange={(e) => setAt(Number(e.target.value))} />
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="Jump to">
        {CLOCK_PARTS.map((p) => <button key={p.name} className="chip !px-1" aria-pressed={p === part} onClick={() => setAt(((p.from + p.to) / 2) % 1440)}>{p.name}</button>)}
      </div>
      <div aria-live="polite" className="border-t border-anatomy/15 pt-2">
        <h2 className="font-serif text-xl font-light">{part.name}</h2>
        <p className="text-[14.5px] leading-relaxed">{part.simple}</p>
        {science && <p className="mt-1 text-[13px] text-mute">{part.science}</p>}
        <div className="mt-1"><ClaimNote id={part.claim} hideText /></div>
      </div>
    </div>
  );
}

const MEMORY_STEPS = [
  { title: 'You learn something', text: 'The hippocampus helps bind the pieces together. Other areas hold the sights, sounds and meaning.', on: [0, 1, 2, 3], centre: true },
  { title: 'You fall asleep', text: 'In deep sleep, some of the same cells become active again. It is a new round of activity, not a copy being moved.', on: [0, 2], centre: true },
  { title: 'The links settle', text: 'Over time, the pieces may hold together better by themselves. Some memories fade, and that is normal.', on: [0, 1, 2, 3], centre: false },
];
export function SleepMemory() {
  const [step, setStep] = useState(0);
  const s = MEMORY_STEPS[step];
  const spots: [number, number, string][] = [[60, 34, 'Sight'], [260, 34, 'Sound'], [60, 126, 'Place'], [260, 126, 'Meaning']];
  return (
    <div className="space-y-2">
      <figure className="border border-anatomy/20 p-2">
        <figcaption className="text-[12.5px] text-mute">Conceptual diagram of a leading theory. Not a file being moved.</figcaption>
        <svg viewBox="0 0 320 160" className="w-full" role="img" aria-label={`${s.title}. ${s.text}`}>
          {spots.map(([x, y], i) => <line key={i} x1={x} y1={y} x2="160" y2="80" stroke="#b3381a" strokeWidth={s.centre && s.on.includes(i) ? 2 : 0.6} strokeOpacity={s.centre && s.on.includes(i) ? 1 : 0.3} />)}
          <path d="M60 34 H260 V126 H60 Z" fill="none" stroke="#0a626e" strokeWidth={step === 2 ? 2.2 : 0.6} strokeOpacity={step === 2 ? 1 : 0.3} />
          {spots.map(([x, y, name], i) => <g key={name}><circle cx={x} cy={y} r="24" fill={s.on.includes(i) ? '#dfe7e8' : '#fbf6ee'} stroke="#0a626e" /><text x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="#181a33">{name}</text></g>)}
          <rect x="112" y="64" width="96" height="32" fill={s.centre ? '#f0dfd5' : '#fbf6ee'} stroke="#b3381a" /><text x="160" y="84" textAnchor="middle" fontSize="12" fill="#181a33">Hippocampus</text>
        </svg>
      </figure>
      <div aria-live="polite">
        <h2 className="font-serif text-xl font-light">{step + 1}. {s.title}</h2>
        <p className="text-[14.5px] leading-relaxed">{s.text}</p>
      </div>
      <div className="flex gap-1.5">
        <button className="chip flex-1" disabled={step === 0} onClick={() => setStep(step - 1)}>‹ Back</button>
        <button className="chip flex-1" disabled={step === 2} onClick={() => setStep(step + 1)}>Next ›</button>
      </div>
      <p className="text-[12.5px] text-mute">You can try the memory experiment on different days. A change in your score could come from practice, the time of day or chance. It cannot show what your sleep did.</p>
    </div>
  );
}

const START: Record<'A' | 'B', SleepRoutine> = {
  A: { bed: 1410, wake: 390, freeBed: 90, freeWake: 600 },
  B: { bed: 1350, wake: 390, freeBed: 1380, freeWake: 450 },
};
export function SleepRoutines() {
  const [routines, setRoutines] = useState(START);
  const [age, setAge] = useState(1);
  const sides = ['A', 'B'] as const;
  const change = (side: 'A' | 'B', key: keyof SleepRoutine, text: string) => {
    const value = parseClock(text);
    if (value !== null) setRoutines({ ...routines, [side]: { ...routines[side], [key]: value } });
  };
  const seen = { A: describeSleep(routines.A), B: describeSleep(routines.B) };
  return (
    <div className="space-y-3">
      {sides.map((side) => {
        const r = routines[side], d = seen[side];
        return (
          <fieldset key={side} className="border border-anatomy/20 p-3">
            <legend className="px-1 font-serif text-lg">Routine {side}</legend>
            {([['bed', 'To bed on most days'], ['wake', 'Up on most days'], ['freeBed', 'To bed on days off'], ['freeWake', 'Up on days off']] as const).map(([key, label]) => (
              <Row key={key} label={label}><input type="time" required className={field} value={clockText(r[key])} onChange={(e) => change(side, key, e.target.value)} /></Row>
            ))}
            {/* From 18:00 to 12:00 the next day. */}
            {([['Most days', r.bed, d.usual], ['Days off', r.freeBed, d.free]] as const).map(([label, bed, length]) => {
              const from = (((bed - 1080) % 1440) + 1440) % 1440;
              return (
                <div key={label} className="mt-1.5 text-[12.5px]">
                  <span className="flex justify-between"><span>{label}</span><span className="tabular-nums">{duration(length)} for sleep</span></span>
                  <span aria-hidden className="relative block h-3 overflow-hidden bg-anatomy/10"><span className="absolute inset-y-0 bg-[#5d6785]" style={{ left: `${(from / 1440) * 100}%`, width: `${(length / 1440) * 100}%` }} /></span>
                </div>
              );
            })}
          </fieldset>
        );
      })}
      <table className="w-full text-[13.5px]" aria-live="polite">
        <caption className="sr-only">The two sleep routines compared</caption>
        <thead><tr className="text-left text-mute"><th scope="col" className="font-normal">What differs</th><th scope="col">A</th><th scope="col">B</th></tr></thead>
        <tbody className="tabular-nums">
          {([['Room for sleep in a week', 'week'], ['Bedtime moves on days off', 'bedShift'], ['Wake time moves on days off', 'wakeShift']] as const).map(([label, key]) => (
            <tr key={key} className="border-t border-anatomy/10"><th scope="row" className="py-1.5 text-left font-normal">{label}</th><td>{duration(seen.A[key])}</td><td>{duration(seen.B[key])}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="text-[12.5px] text-mute">Time set aside for sleep, counted as five usual days and two days off. It is not time asleep.</p>
      <div className="border-t border-anatomy/15 pt-1">
        <Row label="Public advice for age">
          <select className={field} value={age} onChange={(e) => setAge(Number(e.target.value))}>{SLEEP_BY_AGE.map(([a], i) => <option key={a} value={i}>{a}</option>)}</select>
        </Row>
        <p className="text-[14px]"><strong>{SLEEP_BY_AGE[age][1]}</strong> of sleep. People differ, and some nights are short for everyone. NeuraLens does not save this choice.</p>
        <div className="mt-1 space-y-1.5"><ClaimNote id="sleep-amount" hideText /><ClaimNote id="sleep-regular" /></div>
      </div>
    </div>
  );
}
