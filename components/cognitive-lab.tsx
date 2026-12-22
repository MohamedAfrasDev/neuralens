'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { structure } from '@/lib/anatomy';
import { COLOURS, sequence, stroopTrials, summarise, switchTrials, median, type Result, type StroopTrial, type SwitchTrial } from '@/lib/experiments';
import { useLab } from '@/lib/store';

const EXPERIMENTS = [
  { id: 'reaction', name: 'Reaction time', about: 'Press as soon as the panel lights up. Five rounds.', structures: ['parietal', 'frontal'], Run: Reaction },
  { id: 'attention', name: 'Attention', about: 'The Stroop task: name the ink colour and ignore the word. 20 rounds.', structures: ['acc', 'prefrontal'], Run: Stroop },
  { id: 'memory', name: 'Memory', about: 'Watch the squares light up, then repeat the order. It grows until you miss.', structures: ['prefrontal', 'parietal', 'hippocampus'], Run: Memory },
  { id: 'switching', name: 'Task switching', about: 'The rule changes from trial to trial. 24 rounds.', structures: ['prefrontal', 'parietal'], Run: Switching },
];

export function CognitiveLab() {
  const set = useLab((s) => s.set);
  const [id, setId] = useState('reaction');
  const [run, setRun] = useState(0);
  const current = EXPERIMENTS.find((e) => e.id === id)!;

  useEffect(() => set({ experimentStructures: current.structures }), [current, set]);

  return (
    <aside className="rv-right glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(440px,48vw)] lg:overflow-y-auto">
      <h2 data-enter className="eyebrow">Cognitive Lab</h2>
      <div data-enter className="mt-3 grid grid-cols-2 gap-1.5 lg:grid-cols-4" role="group" aria-label="Choose an experiment">
        {EXPERIMENTS.map((e) => (
          <button key={e.id} className="chip" aria-pressed={e.id === id} onClick={() => setId(e.id)}>
            {e.name}
          </button>
        ))}
      </div>
      <p data-enter className="mt-4 text-[13.5px] leading-relaxed">{current.about}</p>
      <div data-enter className="mt-4">
        <current.Run key={`${id}-${run}`} restart={() => setRun((r) => r + 1)} />
      </div>
      <p data-enter className="mt-5 border-t border-anatomy/10 pt-3 text-[11.5px] leading-relaxed text-mute">
        Highlighted: {current.structures.map((s) => structure(s).name.toLowerCase()).join(', ')}. These are areas research
        associates with this kind of task, not a reading of your brain. Scores are for curiosity, not diagnosis, and stay in
        your browser.
      </p>
    </aside>
  );
}

const big = 'grid h-52 w-full select-none place-items-center rounded-xl border border-anatomy/10 bg-ink/70 text-center';
const start = 'mt-3 w-full rounded-full bg-anatomy py-2.5 text-[13px] font-medium text-ink';

/** Calls `handler` for the listed keys while mounted. */
function useKeys(keys: string[], handler: (index: number) => void) {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  const list = keys.join(',');
  useEffect(() => {
    const abort = new AbortController();
    window.addEventListener(
      'keydown',
      (e) => {
        const index = list.split(',').indexOf(e.key.toLowerCase());
        if (index >= 0 && !e.repeat) latest.current(index);
      },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [list]);
}

function Score({ rows, note, restart }: { rows: [string, string][]; note: string; restart: () => void }) {
  return (
    <div role="status">
      <dl className="grid grid-cols-[1fr_auto] gap-y-2 rounded-xl border border-select/30 bg-ink/70 p-4 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-mute">{label}</dt>
            <dd className="text-right font-serif text-xl tabular-nums text-select">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[12.5px] leading-relaxed text-mute">{note}</p>
      <button className={start} onClick={restart}>Try again</button>
    </div>
  );
}

const ms = (value: number | null) => (value === null ? '–' : `${Math.round(value)} ms`);

function Reaction({ restart }: { restart: () => void }) {
  const [phase, setPhase] = useState<'idle' | 'wait' | 'go' | 'early' | 'done'>('idle');
  const [times, setTimes] = useState<number[]>([]);
  const shown = useRef(0);

  useEffect(() => {
    if (phase === 'wait') {
      const timer = setTimeout(() => setPhase('go'), 1200 + Math.random() * 2300);
      return () => clearTimeout(timer);
    }
    if (phase === 'go') {
      const frame = requestAnimationFrame(() => (shown.current = performance.now()));
      return () => cancelAnimationFrame(frame);
    }
  }, [phase]);

  const press = () => {
    if (phase === 'go') {
      const next = [...times, performance.now() - shown.current];
      setTimes(next);
      setPhase(next.length === 5 ? 'done' : 'wait');
    } else if (phase === 'wait') setPhase('early');
    else if (phase !== 'done') setPhase('wait');
  };
  useKeys([' '], press);

  if (phase === 'done')
    return (
      <Score
        restart={restart}
        rows={[['Median', ms(median(times))], ['Fastest', ms(Math.min(...times))]]}
        note="Reaction time includes your screen and input device, so compare only your own runs on the same machine."
      />
    );

  return (
    <button onPointerDown={press} className={`${big} ${phase === 'go' ? '!bg-accent text-ink' : ''}`}>
      <span className="font-serif text-2xl">
        {phase === 'idle' && 'Tap or press space to start'}
        {phase === 'wait' && 'Wait for the light…'}
        {phase === 'go' && 'Now!'}
        {phase === 'early' && 'Too soon. Tap to retry'}
        <span className="mt-2 block font-sans text-xs opacity-70">{times.length} of 5</span>
      </span>
    </button>
  );
}

/** Steps through a list of trials, timing each answer from the frame it appeared. */
function useTrials<T>(make: () => T[]) {
  const [trials, setTrials] = useState<T[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const shown = useRef(0);
  const index = results.length;
  useEffect(() => {
    const frame = requestAnimationFrame(() => (shown.current = performance.now()));
    return () => cancelAnimationFrame(frame);
  }, [index, trials]);
  return {
    trial: trials[index] as T | undefined,
    index,
    total: trials.length,
    results,
    begin: () => setTrials(make()),
    answer: (correct: boolean, hard: boolean) =>
      setResults((r) => [...r, { ms: performance.now() - shown.current, correct, hard }]),
  };
}

function Stroop({ restart }: { restart: () => void }) {
  const t = useTrials<StroopTrial>(() => stroopTrials(20));
  const choose = (i: number) => t.trial && t.answer(i === t.trial.ink, t.trial.word !== t.trial.ink);
  useKeys(['1', '2', '3', '4'], choose);

  if (!t.total) return <button className={start} onClick={t.begin}>Start</button>;
  if (!t.trial) {
    const s = summarise(t.results);
    return (
      <Score
        restart={restart}
        rows={[['Matching word', ms(s.easy)], ['Conflicting word', ms(s.hard)], ['Interference', ms(s.cost)], ['Accuracy', `${Math.round(s.accuracy * 100)}%`]]}
        note="Most people are slower when the word and ink disagree. That gap is the Stroop interference effect."
      />
    );
  }
  return (
    <>
      <div className={big}>
        <span className="font-serif text-6xl" style={{ color: COLOURS[t.trial.ink].hex }}>{COLOURS[t.trial.word].name}</span>
        <span className="text-xs text-mute">{t.index + 1} of {t.total} · choose the ink colour</span>
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5">
        {COLOURS.map((c, i) => (
          <button key={c.name} className="chip !min-h-11" onClick={() => choose(i)}>
            {c.name}
            <span className="block text-[10px] text-mute">{i + 1}</span>
          </button>
        ))}
      </div>
    </>
  );
}

function Switching({ restart }: { restart: () => void }) {
  const t = useTrials<SwitchTrial>(() => switchTrials(24));
  const choose = (i: number) => t.trial && t.answer(i === t.trial.answer, t.trial.switched);
  useKeys(['f', 'j'], choose);

  if (!t.total)
    return (
      <>
        <p className="text-[13px] leading-relaxed text-mute">
          When the screen says <strong className="text-anatomy">Number</strong>: odd is left, even is right. When it says{' '}
          <strong className="text-anatomy">Letter</strong>: vowel is left, consonant is right. Keys F and J.
        </p>
        <button className={start} onClick={t.begin}>Start</button>
      </>
    );
  if (!t.trial) {
    const s = summarise(t.results);
    return (
      <Score
        restart={restart}
        rows={[['Same rule', ms(s.easy)], ['Rule switched', ms(s.hard)], ['Switch cost', ms(s.cost)], ['Accuracy', `${Math.round(s.accuracy * 100)}%`]]}
        note="The extra time after a change of rule is called the switch cost."
      />
    );
  }
  const number = t.trial.rule === 'number';
  return (
    <>
      <div className={big}>
        <span className="eyebrow !text-accent">{number ? 'Number' : 'Letter'}</span>
        <span className="font-serif text-6xl">{t.trial.digit} {t.trial.letter}</span>
        <span className="text-xs text-mute">{t.index + 1} of {t.total}</span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button className="chip !min-h-12" onClick={() => choose(0)}>{number ? 'Odd' : 'Vowel'} · F</button>
        <button className="chip !min-h-12" onClick={() => choose(1)}>{number ? 'Even' : 'Consonant'} · J</button>
      </div>
    </>
  );
}

function Memory({ restart }: { restart: () => void }) {
  const [order, setOrder] = useState<number[]>([]);
  const [shownStep, setShownStep] = useState(0);
  const [entered, setEntered] = useState(0);
  const [over, setOver] = useState(false);
  // Each square takes two ticks: lit, then dark.
  const watching = shownStep < order.length * 2;
  const lit = watching && shownStep % 2 === 0 ? order[shownStep / 2] : -1;

  useEffect(() => {
    if (!watching) return;
    const timer = setTimeout(() => setShownStep((s) => s + 1), shownStep % 2 === 0 ? 560 : 220);
    return () => clearTimeout(timer);
  }, [watching, shownStep]);

  const next = useCallback((length: number) => {
    setOrder(sequence(length, 9));
    setShownStep(0);
    setEntered(0);
  }, []);

  function tap(cell: number) {
    if (watching || over) return;
    if (order[entered] !== cell) setOver(true);
    else if (entered + 1 === order.length) next(order.length + 1);
    else setEntered(entered + 1);
  }

  if (!order.length) return <button className={start} onClick={() => next(3)}>Start</button>;
  if (over)
    return (
      <Score
        restart={restart}
        rows={[['Longest sequence', order.length > 3 ? String(order.length - 1) : 'Under 3']]}
        note="This is a simple spatial span task, a way of probing short-term memory for locations."
      />
    );
  return (
    <>
      <div className="mx-auto grid max-w-64 grid-cols-3 gap-2">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            aria-label={`Square ${i + 1}${lit === i ? ', lit' : ''}`}
            onClick={() => tap(i)}
            className={`aspect-square rounded-lg border border-anatomy/10 transition-colors active:bg-accent/60 ${
              lit === i ? 'bg-select shadow-[0_0_24px_#c07f18]' : 'bg-ink/70'
            }`}
          />
        ))}
      </div>
      <p role="status" className="mt-3 text-center text-[13px] text-mute">
        {watching ? 'Watch…' : `Your turn · ${entered} of ${order.length}`}
      </p>
    </>
  );
}
