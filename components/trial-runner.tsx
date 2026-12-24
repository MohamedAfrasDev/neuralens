'use client';

/** Presents timed two-choice trials in blocks: fixation, stimulus, response, with pauses and interruptions. */
import { useEffect, useRef, useState } from 'react';
import { validity, type Block, type Record_, type Trial } from '@/lib/trials';

const BLANK_MS = 450;
const FEEDBACK_MS = 700;
const primary = 'mt-3 w-full bg-anatomy py-2.5 text-[13px] font-medium text-ink hover:bg-accent';
const panel = 'grid h-52 w-full select-none place-items-center rounded-xl border border-anatomy/10 bg-ink/70 px-4 text-center';

type Phase = 'intro' | 'sum' | 'blank' | 'stimulus' | 'feedback' | 'paused';

interface Props {
  blocks: Block[];
  /** Button names, in answer order. */
  labels: (trial: Trial) => readonly string[];
  /** One key per button. */
  keys?: readonly string[];
  show: (trial: Trial) => React.ReactNode;
  onDone: (records: Record_[], premature: number) => void;
  onAbandon: () => void;
}

export function TrialRunner({ blocks, labels, keys = ['f', 'j'], show, onDone, onAbandon }: Props) {
  const [leaving, setLeaving] = useState(false);
  const [at, setAt] = useState({ block: 0, trial: 0 });
  const [phase, setPhase] = useState<Phase>('intro');
  const [note, setNote] = useState('');
  const records = useRef<Record_[]>([]);
  const premature = useRef(0);
  const shown = useRef(0);
  /** Set once a response is taken, so a second key in the same frame is ignored. */
  const answered = useRef(false);
  /** Set when a trial was lost after it had been seen: continuing moves on instead of showing it again. */
  const moveOn = useRef(false);
  /** Bumped to restart the blank interval after an early press. */
  const [waits, setWaits] = useState(0);
  const block = blocks[at.block];
  const trial = block.trials[at.trial];

  useEffect(() => {
    if (phase === 'blank') {
      const timer = setTimeout(() => setPhase('stimulus'), BLANK_MS);
      return () => clearTimeout(timer);
    }
    if (phase === 'stimulus') {
      answered.current = false;
      shown.current = 0;
      const frame = requestAnimationFrame(() => (shown.current = performance.now()));
      return () => cancelAnimationFrame(frame);
    }
  }, [phase, at, waits]);

  const begin = (t: Trial) => setPhase(t.interrupt ? 'sum' : 'blank');

  function advance() {
    const next = at.trial + 1;
    if (next < block.trials.length) {
      setAt({ block: at.block, trial: next });
      begin(block.trials[next]);
    } else if (at.block + 1 < blocks.length) {
      setAt({ block: at.block + 1, trial: 0 });
      setPhase('intro');
    } else onDone(records.current, premature.current);
  }

  function respond(choice: number) {
    if (phase === 'blank') {
      premature.current++;
      setWaits((n) => n + 1);
      return;
    }
    if (phase !== 'stimulus' || answered.current) return;
    answered.current = true;
    // A press before the first painted frame cannot be a response to it.
    const ms = shown.current ? performance.now() - shown.current : 0;
    const correct = choice === trial.answer;
    const invalid = validity(ms);
    records.current.push({ block: block.id, practice: block.practice, trial, ms, correct, invalid });
    if (block.practice || invalid) {
      setNote(invalid === 'premature' ? 'Too early' : invalid === 'slow' ? 'Too slow, not counted' : correct ? 'Correct' : 'Not that one');
      setPhase('feedback');
    } else advance();
  }

  const latest = useRef({ respond, advance, hide: () => {} });
  useEffect(() => {
    latest.current = {
      respond,
      advance,
      hide: () => {
        if (phase === 'intro' || phase === 'paused') return;
        // Losing focus and hiding the tab arrive together; the trial is recorded once.
        if (phase === 'stimulus' && !answered.current) {
          answered.current = true;
          records.current.push({ block: block.id, practice: block.practice, trial, ms: 0, correct: false, invalid: 'hidden' });
        }
        moveOn.current = phase === 'stimulus' || phase === 'feedback';
        setPhase('paused');
      },
    };
  });

  useEffect(() => {
    if (phase !== 'feedback') return;
    const timer = setTimeout(() => latest.current.advance(), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [phase, at]);

  const list = keys.join(',');
  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    window.addEventListener(
      'keydown',
      (e) => {
        const choice = list.split(',').indexOf(e.key.toLowerCase());
        if (choice < 0 || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        e.preventDefault();
        latest.current.respond(choice);
      },
      { signal },
    );
    document.addEventListener('visibilitychange', () => document.hidden && latest.current.hide(), { signal });
    window.addEventListener('blur', () => latest.current.hide(), { signal });
    return () => abort.abort();
  }, [list]);

  const answerable = phase === 'blank' || phase === 'stimulus' || phase === 'feedback';
  const total = blocks.length;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-[11.5px] text-mute">
        <span>
          Block {at.block + 1} of {total} · {block.title}
        </span>
        <button className="underline underline-offset-2" onClick={() => (leaving ? onAbandon() : setLeaving(true))} onBlur={() => setLeaving(false)}>
          {leaving ? 'Click again to discard this run' : 'Stop and discard'}
        </button>
      </div>
      <div
        role="progressbar"
        aria-label="Trials completed in this block"
        aria-valuemin={0}
        aria-valuemax={block.trials.length}
        aria-valuenow={at.trial}
        className="mb-2 h-1 overflow-hidden rounded bg-anatomy/10"
      >
        <span className="block h-full bg-accent" style={{ width: `${(at.trial / block.trials.length) * 100}%` }} />
      </div>

      {phase === 'intro' && (
        <div className={panel}>
          <div>
            <p className="font-serif text-2xl">{block.title}</p>
            <p className="mt-2 text-[13px] leading-relaxed text-mute">{block.instruction}</p>
            <button className={primary} onClick={() => begin(trial)} autoFocus>
              Start {block.practice ? 'practice' : 'block'}
            </button>
          </div>
        </div>
      )}
      {phase === 'paused' && (
        <div className={panel}>
          <div>
            <p className="text-[13px] leading-relaxed text-mute">The window lost focus. A trial that was on screen is not counted.</p>
            <button
              className={primary}
              onClick={() => {
                if (!moveOn.current) return begin(trial);
                moveOn.current = false;
                advance();
              }}
            >
              Continue
            </button>
          </div>
        </div>
      )}
      {phase === 'sum' && trial.interrupt && <Sum {...trial.interrupt} onDone={() => setPhase('blank')} />}
      {answerable && (
        <>
          <div className={panel} aria-live="off">
            {phase === 'stimulus' ? show(trial) : <span className="font-serif text-3xl text-mute">{phase === 'feedback' ? note : '+'}</span>}
          </div>
          <div className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${keys.length}, minmax(0, 1fr))` }}>
            {labels(trial).map((label, i) => (
              <button key={label} className="chip !min-h-12" onPointerDown={() => respond(i)} onClick={(e) => e.detail === 0 && respond(i)}>
                {label}
                <span className="block text-[10.5px] text-mute">{keys[i].toUpperCase()}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <p className="mt-2 text-right text-[11px] tabular-nums text-mute">
        {at.trial + 1} / {block.trials.length}
      </p>
    </div>
  );
}

/** A brief unrelated task: the controlled interruption. */
function Sum({ a, b, onDone }: { a: number; b: number; onDone: () => void }) {
  const answer = a + b;
  const choices = [answer - 10, answer, answer + 1].sort((x, y) => ((x * 7 + a) % 11) - ((y * 7 + a) % 11));
  return (
    <div className={`${panel} !border-select/40`}>
      <div>
        <p className="eyebrow !text-select">Interruption</p>
        <p className="mt-2 font-serif text-4xl">
          {a} + {b}
        </p>
        <div className="mt-3 flex justify-center gap-2">
          {choices.map((c) => (
            <button key={c} className="chip !min-h-11 px-5" onClick={onDone}>
              {c}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
