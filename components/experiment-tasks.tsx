'use client';

/** The four interactive tasks. Each reports what it measured and nothing else. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExperimentId, Outcome } from '@/lib/experiment-guides';
import { COLOURS, sequence, stroopTrials, summarise, switchTrials, median, type Result, type StroopTrial, type SwitchTrial } from '@/lib/experiments';

interface TaskProps {
  onDone: (outcome: Outcome) => void;
}

const big = 'grid h-52 w-full select-none place-items-center rounded-xl border border-anatomy/10 bg-ink/70 text-center';
export const primary = 'mt-3 w-full rounded-full bg-anatomy py-2.5 text-[13px] font-medium text-ink';
const ms = (value: number | null) => (value === null ? '–' : `${Math.round(value)} ms`);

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
        if (index < 0 || e.repeat) return;
        // Space would otherwise also scroll the page or press the focused button.
        e.preventDefault();
        latest.current(index);
      },
      { signal: abort.signal },
    );
    return () => abort.abort();
  }, [list]);
}

function Reaction({ onDone }: TaskProps) {
  const [phase, setPhase] = useState<'idle' | 'wait' | 'go' | 'early'>('idle');
  const [times, setTimes] = useState<number[]>([]);
  const early = useRef(0);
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
    if (times.length === 5) return;
    if (phase === 'go') {
      const next = [...times, performance.now() - shown.current];
      setTimes(next);
      if (next.length < 5) return setPhase('wait');
      onDone({
        stats: [
          ['Median', ms(median(next))],
          ['Fastest', ms(Math.min(...next))],
          ['Slowest', ms(Math.max(...next))],
          ['Early presses', String(early.current)],
        ],
        summary: `Your five responses spread over ${Math.round(Math.max(...next) - Math.min(...next))} ms.`,
        rounds: next.map((t) => ({ ms: t, kind: 'plain' })),
      });
    } else if (phase === 'wait') {
      early.current++;
      setPhase('early');
    } else setPhase('wait');
  };
  useKeys([' '], press);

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
function useTrials<T>(make: () => T[], finish: (results: Result[]) => void) {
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
    begin: () => setTrials(make()),
    answer: (correct: boolean, hard: boolean) => {
      const next = [...results, { ms: performance.now() - shown.current, correct, hard }];
      setResults(next);
      if (next.length === trials.length) finish(next);
    },
  };
}

/** Outcome of a two-condition task. */
function compare(results: Result[], easy: string, hard: string, cost: string): Outcome {
  const s = summarise(results);
  const gap = s.cost === null ? null : Math.round(s.cost);
  return {
    stats: [
      [easy, ms(s.easy)],
      [hard, ms(s.hard)],
      [cost, gap === null ? '–' : `${gap} ms`],
      ['Accuracy', `${Math.round(s.accuracy * 100)}%`],
    ],
    summary:
      gap === null
        ? 'There were not enough correct answers in both conditions to compare them.'
        : gap > 0
          ? `Your median was ${gap} ms slower in the “${hard.toLowerCase()}” rounds.`
          : `You were not slower in the “${hard.toLowerCase()}” rounds this time. With so few rounds, that can happen by chance.`,
    rounds: results.map((r) => ({ ms: r.ms, kind: !r.correct ? 'wrong' : r.hard ? 'hard' : 'plain' })),
    hardLabel: hard,
  };
}

function Stroop({ onDone }: TaskProps) {
  const t = useTrials<StroopTrial>(
    () => stroopTrials(20),
    (results) => onDone(compare(results, 'Matching word', 'Conflicting word', 'Interference')),
  );
  const choose = (i: number) => t.trial && t.answer(i === t.trial.ink, t.trial.word !== t.trial.ink);
  useKeys(['1', '2', '3', '4'], choose);

  if (!t.trial) return t.total ? null : <button className={primary} onClick={t.begin}>Start</button>;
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

function Switching({ onDone }: TaskProps) {
  const t = useTrials<SwitchTrial>(
    () => switchTrials(24),
    (results) => onDone(compare(results, 'Same rule', 'Rule switched', 'Switch cost')),
  );
  const choose = (i: number) => t.trial && t.answer(i === t.trial.answer, t.trial.switched);
  useKeys(['f', 'j'], choose);

  if (!t.trial)
    return t.total ? null : (
      <>
        <p className="text-[13px] leading-relaxed text-mute">
          When the screen says <strong className="text-anatomy">Number</strong>: odd is left, even is right. When it says{' '}
          <strong className="text-anatomy">Letter</strong>: vowel is left, consonant is right. Keys F and J.
        </p>
        <button className={primary} onClick={t.begin}>Start</button>
      </>
    );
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

function Memory({ onDone }: TaskProps) {
  const [order, setOrder] = useState<number[]>([]);
  const [shownStep, setShownStep] = useState(0);
  const [entered, setEntered] = useState(0);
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
    if (watching) return;
    if (order[entered] !== cell) {
      const span = order.length - 1;
      onDone({
        stats: [
          ['Longest sequence', order.length > 3 ? String(span) : 'Under 3'],
          ['Missed at length', String(order.length)],
        ],
        summary:
          order.length > 3
            ? `You repeated ${span} locations in order before missing at ${order.length}.`
            : 'The first sequence of three was missed. Try again when you are ready.',
      });
    } else if (entered + 1 === order.length) next(order.length + 1);
    else setEntered(entered + 1);
  }

  if (!order.length) return <button className={primary} onClick={() => next(3)}>Start</button>;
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

export const TASKS: Record<ExperimentId, (props: TaskProps) => React.ReactNode> = {
  reaction: Reaction,
  attention: Stroop,
  memory: Memory,
  switching: Switching,
};
