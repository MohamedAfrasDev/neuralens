'use client';

/** Each experiment as a lesson: introduction, task, your results, the research, everyday use. */
import { useEffect, useRef, useState } from 'react';
import { GUIDES, type ExperimentId, type Guide, type Outcome } from '@/lib/experiment-guides';
import type { Source } from '@/lib/part-info';
import { useLab } from '@/lib/store';
import { TASKS, primary } from './experiment-tasks';

const STEPS = ['Introduction', 'Experiment', 'Results', 'Brain', 'Apply'] as const;
const heading = 'eyebrow mb-1.5 mt-5';
const body = 'text-[13.5px] leading-relaxed';

export function CognitiveLab() {
  const set = useLab((s) => s.set);
  const [id, setId] = useState<ExperimentId>('reaction');
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const [region, setRegion] = useState(0);
  const outcomes = useLab((s) => s.outcomes);
  const panel = useRef<HTMLElement>(null);
  const guide = GUIDES.find((g) => g.id === id)!;
  const outcome = outcomes[id];
  const Task = TASKS[id];

  // The brain is only marked while the step that explains the mark is open.
  useEffect(() => set({ labRegion: step === 3 ? guide.regions[region] : null }), [guide, step, region, set]);
  useEffect(() => () => set({ labRegion: null }), [set]);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [id, step]);

  const restart = () => {
    setRun((r) => r + 1);
    setStep(1);
  };

  return (
    <aside ref={panel} className="rv-right glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(440px,48vw)] lg:overflow-y-auto">
      <h2 data-enter className="eyebrow">Cognitive Lab</h2>
      <div data-enter className="mt-3 grid grid-cols-2 gap-1.5 lg:grid-cols-4" role="group" aria-label="Choose an experiment">
        {GUIDES.map((g) => (
          <button
            key={g.id}
            className="chip"
            aria-pressed={g.id === id}
            onClick={() => {
              setId(g.id);
              setStep(0);
              setRegion(0);
            }}
          >
            {g.name}
          </button>
        ))}
      </div>

      <ol data-enter className="mt-4 flex justify-between border-b border-anatomy/10 text-[11.5px]">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              className={`-mb-px border-b-2 px-0.5 pb-2 disabled:opacity-40 ${i === step ? 'border-accent font-medium' : 'border-transparent text-mute hover:text-anatomy'}`}
              aria-current={i === step ? 'step' : undefined}
              disabled={i === 2 && !outcome}
              onClick={() => setStep(i)}
            >
              <span className="mr-0.5 tabular-nums max-sm:hidden">{i + 1}.</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <h3 className="mt-4 font-serif text-2xl font-light leading-tight">{guide.question}</h3>
          <h4 className={heading}>What it demonstrates</h4>
          <p className={body}>{guide.demonstrates}</p>
          <h4 className={heading}>What you will do</h4>
          <p className={body}>{guide.task}</p>
          <h4 className={heading}>What gets measured</h4>
          <p className={body}>{guide.measures}</p>
          <p className="mt-4 text-[11.5px] leading-relaxed text-mute">
            This records only your responses. It does not measure brain activity or diagnose anything, and nothing leaves your browser.
          </p>
          <button className={primary} onClick={() => setStep(1)}>
            Start the experiment
          </button>
        </>
      )}

      {step === 1 && (
        <div className="mt-4">
          <p className="mb-3 text-[13px] leading-relaxed text-mute">{guide.task}</p>
          <Task
            key={`${id}-${run}`}
            onDone={(result) => {
              set({ outcomes: { ...outcomes, [id]: result } });
              setRun((r) => r + 1);
              setStep(2);
            }}
          />
        </div>
      )}

      {step === 2 && outcome && <Results outcome={outcome} restart={restart} next={() => setStep(3)} />}

      {step === 3 && (
        <Brain guide={guide} region={region} onRegion={setRegion} next={() => setStep(4)} />
      )}

      {step === 4 && (
        <>
          <h4 className={heading}>In everyday life</h4>
          <ul className={`space-y-2 ${body}`}>
            {guide.apply.map((line) => (
              <li key={line} className="border-l-2 border-accent/60 pl-3">
                {line}
              </li>
            ))}
          </ul>
          <h4 className={heading}>What this does not show</h4>
          <p className={`${body} text-mute`}>{guide.limit}</p>
          <button className={primary} onClick={restart}>
            {outcome ? 'Run it again' : 'Try the experiment'}
          </button>
        </>
      )}
    </aside>
  );
}

function Results({ outcome, restart, next }: { outcome: Outcome; restart: () => void; next: () => void }) {
  const longest = Math.max(...(outcome.rounds?.map((r) => r.ms) ?? [1]));
  const colour = { plain: 'bg-accent', hard: 'bg-select', wrong: 'bg-anatomy/25' };
  return (
    <div role="status">
      <h4 className={heading}>Measured in this attempt</h4>
      <dl className="grid grid-cols-2 gap-1.5">
        {outcome.stats.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-anatomy/10 bg-ink/70 p-3">
            <dt className="text-[11.5px] text-mute">{label}</dt>
            <dd className="font-serif text-2xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className={`mt-3 ${body}`}>{outcome.summary}</p>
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
      <p className="mt-3 text-[11.5px] leading-relaxed text-mute">
        Times include your screen and input device. Compare only your own runs on the same machine; these are not clinical norms.
      </p>
      <div className="flex gap-2">
        <button className="chip mt-3 !rounded-full px-4" onClick={restart}>
          Try again
        </button>
        <button className={primary} onClick={next}>
          What is the brain doing?
        </button>
      </div>
    </div>
  );
}

const Cite = ({ source }: { source: Source }) => (
  <a className="text-accent underline underline-offset-2" href={`https://doi.org/${source.doi}`} target="_blank" rel="noreferrer" title={`${source.title}. ${source.journal}.`}>
    {source.cite}
  </a>
);

function Brain({ guide, region, onRegion, next }: { guide: Guide; region: number; onRegion: (i: number) => void; next: () => void }) {
  return (
    <>
      <p className="mt-4 rounded-lg bg-anatomy/5 p-3 text-[12px] leading-relaxed">
        <strong>Illustration, not your brain activity.</strong> Choose an area to see where it is and why research links it to this
        task. Many other areas take part.
      </p>
      <div className="mt-3 space-y-1.5" role="group" aria-label="Choose a brain area">
        {guide.regions.map((r, i) => (
          <div key={r.name} className={`rounded-xl border p-3 ${i === region ? 'border-select/50 bg-select/10' : 'border-anatomy/10'}`}>
            <button className="w-full text-left text-[13.5px] font-medium" aria-pressed={i === region} onClick={() => onRegion(i)}>
              {r.name}
            </button>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mute">{r.role}</p>
            <p className="mt-1 text-[11.5px]">
              <Cite source={r.source} />
            </p>
          </div>
        ))}
      </div>
      <h4 className={heading}>What research found</h4>
      <ul className="space-y-2 text-[13px] leading-relaxed">
        {guide.research.map((item) => (
          <li key={item.finding}>
            {item.finding} <Cite source={item.source} />
          </li>
        ))}
      </ul>
      <button className={primary} onClick={next}>
        Apply what you learned
      </button>
    </>
  );
}
