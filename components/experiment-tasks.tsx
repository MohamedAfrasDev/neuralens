'use client';

/** The five interactive tasks. Each reports what it measured and nothing else. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ExperimentId, Outcome } from '@/lib/experiment-guides';
import { COLOURS, median, sequence } from '@/lib/experiments';
import { analyseFocus, analyseStroop, analyseSwitching, focusPlan, iqr, judgeSwitching, MAX_MS, MIN_MS, seeded, stroopPlan, switchPlan, type Block, type Record_, type Trial } from '@/lib/trials';
import { TrialRunner } from './trial-runner';

interface TaskProps {
  onDone: (outcome: Outcome) => void;
}

const big = 'grid h-52 w-full select-none place-items-center rounded-xl border border-anatomy/10 bg-ink/70 text-center';
export const primary = 'mt-3 w-full bg-anatomy py-2.5 text-[13px] font-medium text-ink hover:bg-accent';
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
  const [goal, setGoal] = useState<5 | 20 | null>(null);
  const [phase, setPhase] = useState<'wait' | 'go' | 'early' | 'paused'>('wait');
  const [times, setTimes] = useState<number[]>([]);
  const early = useRef(0);
  const late = useRef(0);
  const interrupted = useRef(0);
  const shown = useRef(0);
  const running = goal !== null && (phase === 'wait' || phase === 'go');

  useEffect(() => {
    if (goal === null) return;
    if (phase === 'wait') {
      const timer = setTimeout(() => setPhase('go'), 1200 + Math.random() * 2300);
      return () => clearTimeout(timer);
    }
    if (phase === 'go') {
      shown.current = 0;
      const frame = requestAnimationFrame(() => (shown.current = performance.now()));
      return () => cancelAnimationFrame(frame);
    }
  }, [goal, phase, times.length]);

  useEffect(() => {
    if (!running) return;
    const abort = new AbortController();
    const pause = () => {
      interrupted.current++;
      setPhase('paused');
    };
    window.addEventListener('blur', pause, { signal: abort.signal });
    document.addEventListener('visibilitychange', () => document.hidden && pause(), { signal: abort.signal });
    return () => abort.abort();
  }, [running]);

  const press = () => {
    if (goal === null || times.length === goal) return;
    if (phase === 'early' || phase === 'paused') return setPhase('wait');
    const ms_ = phase === 'go' && shown.current ? performance.now() - shown.current : 0;
    // Anything before the light, or too soon after it to be a response to it, is not a trial.
    if (ms_ < MIN_MS) {
      early.current++;
      return setPhase('early');
    }
    if (ms_ > MAX_MS) {
      late.current++;
      return setPhase('wait');
    }
    const next = [...times, ms_];
    setTimes(next);
    if (next.length < goal) return setPhase('wait');
    const spread = iqr(next);
    onDone({
      stats: [
        ['Median', ms(median(next))],
        ['Fastest', ms(Math.min(...next))],
        ['Slowest', ms(Math.max(...next))],
        ['Middle half spread', ms(spread)],
      ],
      summary: `Your median over ${goal} valid responses was ${ms(median(next))}.`,
      rounds: next.map((t) => ({ ms: t, kind: 'plain' })),
      excluded: `Left out: ${early.current} early presses, ${late.current} over 5 s, ${interrupted.current} interrupted by leaving the window.`,
      value: { label: 'Median reaction time', ms: Math.round(median(next)!) },
    });
  };
  useKeys([' '], press);

  if (goal === null)
    return (
      <div className="grid grid-cols-2 gap-1.5">
        <button className={primary} onClick={() => setGoal(5)}>Quick demonstration · 5 tries</button>
        <button className={primary} onClick={() => setGoal(20)}>Full activity · 20 tries</button>
      </div>
    );

  return (
    <button onPointerDown={press} onClick={(e) => e.detail === 0 && press()} className={`${big} ${phase === 'go' ? '!bg-accent text-ink' : ''}`}>
      <span className="font-serif text-2xl">
        {phase === 'wait' && 'Wait for the light…'}
        {phase === 'go' && 'Now!'}
        {phase === 'early' && 'Too soon. Tap to retry'}
        {phase === 'paused' && 'Paused. Tap to continue'}
        <span className="mt-2 block font-sans text-xs opacity-70">{times.length} of {goal} · tap or press space</span>
      </span>
    </button>
  );
}

function Stroop({ onDone }: TaskProps) {
  const [plan, setPlan] = useState<Block[] | null>(null);
  if (!plan) return <button className={primary} onClick={() => setPlan(stroopPlan())}>Start</button>;
  return (
    <TrialRunner
      blocks={plan}
      keys={['1', '2', '3', '4']}
      onAbandon={() => setPlan(null)}
      labels={() => COLOURS.map((c) => c.name)}
      show={(t) => <span className="font-serif text-6xl" style={{ color: COLOURS[t.answer].hex }}>{t.stimulus}</span>}
      onDone={(records, premature) => {
        const a = analyseStroop(records);
        const cost = a.interference === null ? null : Math.round(a.interference);
        onDone({
          stats: [
            ['Interference', signed(a.interference)],
            ['Errors', String(a.matching.errors + a.conflicting.errors)],
            ['Matching accuracy', percent(a.matching.accuracy)],
            ['Conflicting accuracy', percent(a.conflicting.accuracy)],
          ],
          summary:
            cost === null
              ? 'There were not enough correct answers to compare the two kinds of word.'
              : cost > 0
                ? `You were ${cost} ms slower when the word named a different colour.`
                : `You were not slower on conflicting words this time (${cost} ms). That is your actual result.`,
          conditions: [a.matching, a.conflicting],
          excluded: excluded(records, premature),
          trials: trialRows(records, (t) => (t.matching ? 'Matching' : 'Conflicting')),
          value: cost === null ? undefined : { label: 'Colour-word interference', ms: cost },
        });
      }}
    />
  );
}

function Memory({ onDone }: TaskProps) {
  const [order, setOrder] = useState<number[]>([]);
  const [shownStep, setShownStep] = useState(0);
  const [entered, setEntered] = useState(0);
  // Each square takes two ticks: lit, then dark.
  const watching = shownStep < order.length * 2;
  const lit = watching && shownStep % 2 === 0 ? order[shownStep / 2] : -1;

  // A sequence that played while the window was away is replaced, not scored.
  const length = order.length;
  useEffect(() => {
    if (!watching) return;
    const replay = () => {
      setOrder(sequence(length, 9));
      setShownStep(0);
    };
    window.addEventListener('blur', replay);
    return () => window.removeEventListener('blur', replay);
  }, [watching, length]);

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
      <div className="mx-auto grid w-[min(100%,34rem,calc(100svh-13rem))] grid-cols-3 gap-3 sm:gap-4">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            aria-label={`Square ${i + 1}${lit === i ? ', lit' : ''}`}
            onClick={() => tap(i)}
            className={`aspect-square rounded-lg border-2 transition-colors active:bg-accent/60 ${
              lit === i ? 'border-select bg-select shadow-[0_0_32px_#b3381a]' : 'border-accent/45 bg-accent/10'
            }`}
          />
        ))}
      </div>
      <p role="status" className="mt-4 text-center text-lg text-mute">
        {watching ? 'Watch…' : `Your turn · ${entered} of ${order.length}`}
      </p>
    </>
  );
}

const percent = (value: number | null) => (value === null ? '–' : `${Math.round(value * 100)}%`);
const signed = (value: number | null) => (value === null ? '–' : `${value > 0 ? '+' : ''}${Math.round(value)} ms`);

/** Counts of trials left out, in words. */
function excluded(records: Record_[], premature: number): string {
  const count = (kind: Record_['invalid']) => records.filter((r) => !r.practice && r.invalid === kind).length;
  return `Left out: ${count('premature')} too early, ${count('slow')} over 5 s, ${count('hidden')} while the window was away. ${premature} presses before a stimulus appeared.`;
}

/** Every main trial as it happened. */
function trialRows(records: Record_[], name: (trial: Trial, block: Block['id']) => string) {
  return records
    .filter((r) => !r.practice)
    .map((r) => ({ condition: name(r.trial, r.block), ms: r.invalid === 'hidden' ? null : Math.round(r.ms), correct: r.correct, excluded: r.invalid }));
}

function Switching({ onDone }: TaskProps) {
  const [plan, setPlan] = useState<Block[] | null>(null);
  const seed = useRef(0);
  const demo = useRef(false);
  const begin = (length: 'demo' | 'short' | 'full') => {
    demo.current = length === 'demo';
    seed.current = 1 + Math.floor(Math.random() * 1e6);
    setPlan(switchPlan(length, seeded(seed.current)));
  };

  if (!plan)
    return (
      <>
        <p className="text-[13px] leading-relaxed text-mute">
          Parity rule: odd is <strong className="text-anatomy">F</strong>, even is <strong className="text-anatomy">J</strong>. Size rule: less than
          five is <strong className="text-anatomy">F</strong>, greater is <strong className="text-anatomy">J</strong>. Buttons work too.
        </p>
        <button className={primary} onClick={() => begin('demo')}>Quick demonstration · about 40 seconds</button>
        <p className="mt-1.5 text-[12px] text-mute">4 practice and 13 mixed trials. A taste of the task, not a measurement.</p>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <button className="chip !min-h-11" onClick={() => begin('short')}>Short · 78 trials</button>
          <button className="chip !min-h-11" onClick={() => begin('full')}>Full · 138 trials</button>
        </div>
      </>
    );

  return (
    <TrialRunner
      blocks={plan}
      onAbandon={() => setPlan(null)}
      labels={(t) => (t.task === 'parity' ? ['Odd', 'Even'] : ['Less than 5', 'Greater than 5'])}
      show={(t) => (
        <div>
          <span className="eyebrow !text-accent">{t.task === 'parity' ? 'Odd or even?' : 'Less or greater than 5?'}</span>
          <p className="mt-2 font-serif text-6xl">{t.stimulus}</p>
        </div>
      )}
      onDone={(records, premature) => {
        const a = analyseSwitching(records);
        const verdict = judgeSwitching(records, demo.current);
        const cost = verdict.difference;
        const main = records.filter((r) => !r.practice);
        onDone({
          stats: [
            [demo.current ? 'Observed difference, very small sample' : 'Switching cost', signed(cost)],
            ['Median repeat trial', ms(a.repeat.median)],
            ['Median switch trial', ms(a.switched.median)],
            ['Repeat accuracy', percent(a.repeat.accuracy)],
            ['Switch accuracy', percent(a.switched.accuracy)],
            ['Valid trials', `${main.filter((r) => !r.invalid).length} of ${main.length}`],
            ...(demo.current ? [] : [['Mixed vs single rule', signed(a.mixingCost)] as [string, string]]),
          ],
          summary: verdict.summary,
          cautions: verdict.cautions,
          conditions: demo.current ? [a.repeat, a.switched] : [a.repeat, a.switched, a.single],
          excluded: excluded(records, premature),
          trials: trialRows(records, (t, block) => (block !== 'mixed' ? 'Single rule' : t.switched === null ? 'Mixed, first' : t.switched ? 'Switch' : 'Repeat')),
          note: `Trial order number ${seed.current}.`,
          value: cost === null || demo.current ? undefined : { label: 'Switch cost', ms: cost },
        });
      }}
    />
  );
}

function Focus({ onDone }: TaskProps) {
  const [plan, setPlan] = useState<Block[] | null>(null);
  if (!plan) return <button className={primary} onClick={() => setPlan(focusPlan())}>Start</button>;
  return (
    <TrialRunner
      blocks={plan}
      onAbandon={() => setPlan(null)}
      labels={() => ['Present', 'Absent']}
      show={(t) => (
        <div>
          <p className="eyebrow !text-accent">Find</p>
          <p className="font-serif text-5xl">{t.target}</p>
          <p className="mt-4 whitespace-nowrap text-2xl tracking-wide">{t.stimulus}</p>
        </div>
      )}
      onDone={(records, premature) => {
        const a = analyseFocus(records);
        const resume = a.resumeCost === null ? null : Math.round(a.resumeCost);
        const order = plan[1].id === 'calm' ? 'uninterrupted first' : 'interrupted first';
        onDone({
          stats: [
            ['Uninterrupted block', `${(a.calmTotal / 1000).toFixed(1)} s`],
            ['Interrupted block', `${(a.interruptedTotal / 1000).toFixed(1)} s`],
            ['Errors', `${a.calm.errors} vs ${a.interrupted.errors}`],
            ['Right after an interruption', signed(a.resumeCost)],
          ],
          summary: `${
            resume === null
              ? 'There were not enough correct trials to look at the moment after an interruption.'
              : resume > 0
                ? `The first trial after an interruption took ${resume} ms longer than the others in that block.`
                : `The first trial after an interruption was not slower than the others this time (${resume} ms).`
          } You did the ${order}, which can also affect the totals.`,
          conditions: [a.calm, a.interrupted, a.after, a.other],
          excluded: excluded(records, premature),
          trials: trialRows(records, (t, block) => (block === 'calm' ? 'Uninterrupted' : t.interrupt ? 'After interruption' : 'Interrupted block')),
          value: resume === null ? undefined : { label: 'After-interruption cost', ms: resume },
        });
      }}
    />
  );
}

export const TASKS: Record<ExperimentId, (props: TaskProps) => React.ReactNode> = {
  reaction: Reaction,
  attention: Stroop,
  memory: Memory,
  switching: Switching,
  focus: Focus,
};
