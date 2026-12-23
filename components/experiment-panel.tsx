'use client';

/** One experiment in three moves: try it, see what happened, understand the brain behind it. */
import { useEffect, useState } from 'react';
import { GUIDES, type ExperimentId, type Guide, type Outcome } from '@/lib/experiment-guides';
import { scenarioById } from '@/lib/scenarios';
import { pickScenario } from './scenario-parts';
import { useJournal } from '@/lib/journal';
import type { Source } from '@/lib/part-info';
import { useLab, type LabBrain } from '@/lib/store';
import { TASKS, primary } from './experiment-tasks';
import { Results } from './experiment-results';
import { ReadAloud } from './read-aloud';
import { DEMOS } from './try-demo';
import { Workspace } from './workspace';
import { RELATIONS } from '@/lib/relations';

const STEPS = ['Try it', 'See results', 'The brain'] as const;
const body = 'text-[13.5px] leading-relaxed';
const summary = 'flex min-h-11 cursor-pointer select-none items-center text-[13px] font-medium text-accent';

export function ExperimentPanel({ id }: { id: ExperimentId }) {
  const set = useLab((s) => s.set);
  const [step, setStep] = useState(0);
  /** The task is on screen, full size. */
  const [running, setRunning] = useState(false);
  const science = useLab((s) => s.science);
  const [run, setRun] = useState(0);
  const [revealed, setRevealed] = useState(0);
  const outcomes = useLab((s) => s.outcomes);
  const guide = GUIDES.find((g) => g.id === id)!;
  const outcome = outcomes[id];
  const Task = TASKS[id];
  const demo = DEMOS[id];

  // The introduction shows every system involved; the Brain step brings them in one at a time.
  useEffect(() => {
    set({ labBrain: step === 0 ? overview(guide) : step === 2 ? upTo(guide, revealed) : null, activeLink: null });
  }, [guide, step, revealed, set]);
  useEffect(() => () => set({ labBrain: null }), [set]);
  useEffect(() => {
    if (step !== 2 || revealed >= guide.regions.length - 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setRevealed((r) => r + 1), 3000);
    return () => clearTimeout(timer);
  }, [step, revealed, guide]);

  const restart = () => {
    setRun((r) => r + 1);
    setStep(0);
    setRunning(true);
  };
  const explain = () => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setRevealed(still ? guide.regions.length - 1 : 0);
    setStep(2);
  };

  function save(result: Outcome) {
    useJournal.getState().saveExperiment({ at: new Date().toISOString(), experiment: id, stats: result.stats, value: result.value });
  }

  return (
    <>
      <ol className="mt-3 grid grid-cols-3 gap-1">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button
              className={`min-h-11 w-full border-b-2 text-[13px] disabled:opacity-40 ${i === step ? 'border-accent font-semibold' : 'border-anatomy/10 text-mute hover:text-anatomy'}`}
              aria-current={i === step ? 'step' : undefined}
              disabled={i === 1 && !outcome}
              onClick={() => (i === 2 ? explain() : setStep(i))}
            >
              <span className="mr-1 tabular-nums">{i + 1}.</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <>
          <h3 className="mt-4 font-serif text-[1.75rem] font-light leading-tight">{demo.question}</h3>
          <div aria-hidden className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {demo.picture}
          </div>
          <p className="mt-3 text-center text-[16px] leading-relaxed">{demo.say}</p>
          <button className={primary} onClick={() => setRunning(true)}>
            Start
          </button>
          <p className="mt-2 text-[12px] leading-relaxed text-mute">This is an activity, not a test of how clever or healthy you are. Nothing is saved unless you choose to.</p>
          <div className="mt-2 flex justify-center">
            <ReadAloud text={`${demo.question} ${demo.say}`} />
          </div>
          <details className="mt-2 border-t border-anatomy/10" open={science || undefined}>
            <summary className={summary}>How this works</summary>
            <dl className="space-y-2 text-[13px] leading-relaxed">
              {(
                [
                  ['Shows', guide.demonstrates],
                  ['You will', guide.task],
                  ['Measured', guide.measures],
                  ['Time', guide.minutes],
                  ['Limits', guide.limit],
                ] as const
              ).map(([label, value]) => (
                <div key={label}>
                  <dt className="inline font-semibold">{label}: </dt>
                  <dd className="inline">{value}</dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}

      {running && (
        <Workspace title={guide.name} onBack={() => setRunning(false)}>
          <Task
            key={`${id}-${run}`}
            onDone={(result) => {
              set({ outcomes: { ...useLab.getState().outcomes, [id]: result } });
              setRun((r) => r + 1);
              setRunning(false);
              setStep(1);
            }}
          />
        </Workspace>
      )}

      {step === 1 && outcome && <Results key={run} outcome={outcome} restart={restart} next={explain} save={() => save(outcome)} />}

      {step === 2 && (
        <>
          <Brain guide={guide} outcome={outcome} revealed={revealed} onReveal={setRevealed} />
          <h4 className="mt-5 font-serif text-xl font-light">Try one thing</h4>
          <ul className={`mt-1 space-y-2 ${body}`}>
            {guide.apply.map((line) => (
              <li key={line} className="border-l-2 border-accent/60 pl-3">
                {line}
              </li>
            ))}
          </ul>
          <button
            className={primary}
            onClick={() => {
              pickScenario(guide.scenario);
              set({ module: 'scenarios', mode: 'understand' });
            }}
          >
            See it in the “{scenarioById(guide.scenario).name}” story →
          </button>
          <div className="mt-2 flex gap-2">
            <button className="chip flex-1" onClick={restart}>
              {outcome ? 'Run it again' : 'Try the activity'}
            </button>
            {outcome && <SaveButton save={() => save(outcome)} />}
          </div>
        </>
      )}
    </>
  );
}

const unique = <T,>(items: T[]) => [...new Set(items)];

const overview = (guide: Guide): LabBrain => ({
  view: 'left',
  labels: guide.regions,
  primary: guide.regions.flatMap((r) => r.ids),
  supporting: [],
  relations: [],
});

/** Areas up to and including `index`: the newest is prominent, earlier ones step back. */
const upTo = (guide: Guide, index: number): LabBrain => ({
  // Areas near the top of the head are clearest seen from above and to the side.
  view: guide.regions[index].ids.some((id) => /superiorparietal|precentral/.test(id)) ? 'superior' : 'left',
  labels: guide.regions.slice(0, index + 1),
  primary: guide.regions[index].ids,
  supporting: guide.regions.slice(0, index).flatMap((r) => r.ids),
  relations: unique(guide.regions.slice(0, index + 1).flatMap((r) => r.relations ?? [])),
});

function SaveButton({ save }: { save: () => void }) {
  const [saved, setSaved] = useState(false);
  return (
    <button
      className="chip flex-1"
      disabled={saved}
      onClick={() => {
        save();
        setSaved(true);
      }}
    >
      {saved ? 'Saved' : 'Save to journal'}
    </button>
  );
}

const Cite = ({ source }: { source: Source }) => (
  <a className="text-accent underline underline-offset-2" href={`https://doi.org/${source.doi}`} target="_blank" rel="noreferrer" title={`${source.title}. ${source.journal}.`}>
    {source.cite}
  </a>
);

function Brain({ guide, outcome, revealed, onReveal }: { guide: Guide; outcome?: Outcome; revealed: number; onReveal: (i: number) => void }) {
  const science = useLab((s) => s.science);
  return (
    <>
      {outcome && (
        <p className="mt-4 flex items-baseline justify-between gap-2 rounded-xl border border-anatomy/10 bg-ink/70 px-3 py-2">
          <span className="text-[11.5px] text-mute">You measured · {outcome.stats[0][0]}</span>
          <span className="font-serif text-xl tabular-nums">{outcome.stats[0][1]}</span>
        </p>
      )}
      <p className="mt-3 rounded-lg bg-anatomy/5 p-3 text-[12px] leading-relaxed">
        <strong>How the task is generally understood, not your brain activity.</strong> No part of your time belongs to any one area, and many
        others take part.
      </p>
      <p className="mt-3 text-[13px] leading-relaxed">{guide.demonstrates}</p>
      <ol className="mt-3 space-y-1.5">
        {guide.regions.map((r, i) => (
          <li
            key={r.name}
            className={`rounded-xl border p-3 transition-opacity duration-500 ${i === revealed ? 'border-select/50 bg-select/10' : 'border-anatomy/10'} ${i > revealed ? 'opacity-45' : ''}`}
          >
            <button className="w-full text-left text-[13.5px] font-medium" aria-current={i === revealed ? 'step' : undefined} onClick={() => onReveal(i)}>
              {i + 1}. {r.name}
            </button>
            {i <= revealed && (
              <>
                <p className="mt-1 text-[12.5px] leading-relaxed text-mute">{r.role}</p>
                {r.relations?.map((id) => (
                  <p key={id} className="mt-1 border-l-2 border-accent/60 pl-2 text-[12px] leading-relaxed">
                    <span className="font-medium">{RELATIONS[id].label}.</span> {RELATIONS[id].meaning}{' '}
                    <span className="text-mute">A conceptual relationship, not a traced pathway.</span>
                  </p>
                ))}
                {science && (
                  <p className="mt-1 text-[12px]">
                    <Cite source={r.source} />
                  </p>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
      <details className="mt-3 border-t border-anatomy/10" open={science || undefined}>
        <summary className={summary}>Learn the science</summary>
        <ul className="space-y-2 text-[13px] leading-relaxed">
          {guide.research.map((item) => (
            <li key={item.finding}>
              {item.finding} <Cite source={item.source} />
            </li>
          ))}
          {!science &&
            guide.regions.map((r) => (
              <li key={r.name}>
                {r.name}: <Cite source={r.source} />
              </li>
            ))}
        </ul>
      </details>
    </>
  );
}
