'use client';

import { useEffect, useState } from 'react';
import { structure } from '@/lib/anatomy';
import { choose, current, rewind, tally, validPath } from '@/lib/graph';
import { today, useJournal } from '@/lib/journal';
import { labelOf, PARTS } from '@/lib/part-info';
import { ANCHORS, RELATIONS } from '@/lib/relations';
import { duration } from '@/lib/compare';
import { scenarioById, TASK_LABEL, type Scenario, type Task } from '@/lib/scenarios';
import { useLab } from '@/lib/store';
import { ExperimentPanel } from './experiment-panel';
import { SceneCard } from './scene-card';
import { ClaimNote, ModeTabs, ScenarioPicker } from './scenario-parts';

const STEP_SECONDS = 8;
const CORTEX = 0.14;
const heading = 'eyebrow mb-1.5 mt-4';

/** Understand and Experiment. Compare has its own full-width layout. */
export function ScenarioLab() {
  const scenarioId = useLab((s) => s.scenarioId);
  const mode = useLab((s) => s.mode);
  const scenario = scenarioById(scenarioId);
  return mode === 'experiment' ? <Experiment key={scenarioId} scenario={scenario} /> : <Understand key={scenarioId} scenario={scenario} />;
}

function Understand({ scenario }: { scenario: Scenario }) {
  const { paths, ownPatterns, set, lab, inspectId, network, activeLink, cortex, regions } = useLab();
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState<{ text: string; claim?: string } | null>(null);
  const path = validPath(scenario, paths[scenario.id]);
  const node = current(scenario, path);
  const decision = node.choices.length > 1;
  const ended = node.choices.length === 0;
  const { time, switches } = tally(scenario, path);

  const move = (next: string[]) => set({ paths: { ...useLab.getState().paths, [scenario.id]: next }, inspectId: null, activeLink: null });
  const take = (i: number) => {
    const choice = node.choices[i];
    setSaid({ text: choice.consequence, claim: choice.claim });
    move(choose(scenario, path, i));
  };
  const back = (to: number) => {
    setSaid(null);
    setPlaying(false);
    move(rewind(path, to));
  };

  // Autoplay runs through single continuations and waits wherever there is something to decide.
  const running = playing && lab && !decision && !ended;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => {
      setSaid({ text: node.choices[0].consequence, claim: node.choices[0].claim });
      set({ paths: { ...useLab.getState().paths, [scenario.id]: choose(scenario, path, 0) }, inspectId: null, activeLink: null });
    }, STEP_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [running, node, path, scenario, set]);

  const keep = (side: 'a' | 'b') => {
    set({ ownPatterns: { ...ownPatterns, [scenario.id]: { ...ownPatterns[scenario.id], [side]: path } }, mode: 'compare', inspectId: null });
    set({ timeline: { ...useLab.getState().timeline, view: 'session', position: 0, playing: false } });
  };

  const inspected = inspectId ? { name: regions.find((r) => r.id === inspectId)?.name ?? inspectId, info: PARTS[labelOf(inspectId)] } : null;

  return (
    <>
      <aside data-dock="left" className="rv-left glass flex shrink-0 flex-col lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-4 lg:top-16 lg:w-72 xl:w-88">
        <div className="space-y-2 border-b border-anatomy/10 p-3">
          <ModeTabs />
          <ScenarioPicker />
        </div>
        <div className="scroll-thin min-h-0 flex-1 p-3 lg:overflow-y-auto" aria-live="polite">
          {said && (
            <div className="mb-2.5 rounded-lg bg-anatomy/5 p-2.5">
              <p className="text-[12.5px] leading-snug">{said.text}</p>
              <p className="mt-0.5 text-[10.5px] text-mute">A possible consequence, not a certain one.</p>
              {said.claim && <ClaimNote id={said.claim} hideText />}
            </div>
          )}
          <SceneCard key={`${node.id}-${path.length}`} scene={node.scene} />
          <p className="eyebrow mt-3 !text-select">
            Step {path.length} · {TASK_LABEL[node.task]}
          </p>
          <h3 className="mt-1 font-serif text-2xl font-light leading-tight">{node.title}</h3>
          <p className="mt-1.5 text-[13px] leading-relaxed">{node.text}</p>
        </div>
        <div className="border-t border-anatomy/10 p-3">
          <p className="eyebrow mb-1.5">{ended ? 'End of this path' : decision ? 'What do you do?' : 'Next'}</p>
          <div className="space-y-1">
            {node.choices.map((c, i) => (
              <button key={c.label} className="chip w-full !min-h-0 !py-2 !text-left" onClick={() => take(i)}>
                {c.label}
              </button>
            ))}
          </div>
          {ended && (
            <div className="space-y-1.5">
              <p className="text-[12px] text-mute">
                {Object.entries(time)
                  .map(([task, minutes]) => `${TASK_LABEL[task as Task]} ${duration(minutes)}`)
                  .join(' · ')}{' '}
                · {switches} changes of task. Minutes are illustrative.
              </p>
              <div className="grid grid-cols-2 gap-1">
                <button className="chip" onClick={() => keep('a')}>
                  Compare as A
                </button>
                <button className="chip" onClick={() => keep('b')}>
                  Compare as B
                </button>
                <button className="chip" onClick={() => back(0)}>
                  Try another path
                </button>
                <button className="chip" onClick={() => set({ mode: 'experiment', inspectId: null })}>
                  Measure it
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <aside data-dock="right" className="rv-right glass scroll-thin shrink-0 p-3 lg:pointer-events-auto lg:absolute lg:right-4 lg:top-16 lg:max-h-[calc(100%-11.5rem)] lg:w-60 xl:w-72 lg:overflow-y-auto">
        <h2 className="eyebrow">In this moment</h2>
        <ul className="mt-2 space-y-1">
          {[...node.primary.map((id) => [id, true] as const), ...node.supporting.map((id) => [id, false] as const)].map(([id, main]) => (
            <li key={id}>
              <button
                className={`flex w-full items-baseline gap-2 border-l-2 py-0.5 pl-2.5 text-left text-[13px] hover:underline ${main ? 'border-[#d68a1f]' : 'border-[#dcbb8b]'}`}
                onClick={() => set({ inspectId: structure(id).ids[0] })}
                title={structure(id).about}
              >
                {structure(id).name}
                <span className="ml-auto text-[10.5px] text-mute">{main ? 'primary' : 'supporting'}</span>
              </button>
            </li>
          ))}
        </ul>
        {inspected?.info && (
          <div className="mt-2 rounded-xl border border-anatomy/10 p-2.5" aria-live="polite">
            <div className="flex justify-between gap-2">
              <p className="text-[13px] font-medium">{inspected.name}</p>
              <button className="text-[11px] text-mute underline" onClick={() => set({ inspectId: null })}>
                Close
              </button>
            </div>
            <p className="mt-1 text-[12px] leading-relaxed">{inspected.info.what}</p>
          </div>
        )}

        {node.relations.length > 0 && (
          <>
            <h4 className={heading}>Relationships</h4>
            <ul className="space-y-1">
              {node.relations.map((id) => {
                const r = RELATIONS[id];
                return (
                  <li key={id}>
                    <button className="chip w-full !min-h-0 !py-1.5 !text-left" aria-pressed={activeLink === id} onClick={() => set({ activeLink: activeLink === id ? null : id })}>
                      <span aria-hidden className={`mr-2 inline-block h-0.5 w-4 align-middle ${activeLink === id ? 'bg-select' : 'bg-accent'}`} />
                      {r.label}
                    </button>
                    {activeLink === id && (
                      <div className="mt-1 space-y-1 px-1 text-[11.5px] leading-relaxed">
                        <p>{r.meaning}</p>
                        <p className="text-mute">
                          {ANCHORS[r.from].note} {ANCHORS[r.to].note}
                        </p>
                        <p className="text-mute">Limit: {r.limit}</p>
                        <ClaimNote id={r.claim} hideText />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <h4 className={heading}>View</h4>
        <label className="flex items-center gap-2 text-[12px]">
          <input type="checkbox" checked={network} onChange={(e) => set({ network: e.target.checked })} />
          Show relationships
        </label>
        <label className="mt-1.5 block text-[12px]">
          <span className="flex justify-between text-mute">
            Cortex opacity <span className="tabular-nums">{Math.round(cortex * 100)}%</span>
          </span>
          <input type="range" className="w-full" min={0.04} max={1} step={0.02} value={cortex} onChange={(e) => set({ cortex: Number(e.target.value) })} />
        </label>
        {cortex !== CORTEX && (
          <button className="text-[11px] text-accent underline" onClick={() => set({ cortex: CORTEX })}>
            Reset opacity
          </button>
        )}
        <p className="mt-1 text-[11px] leading-relaxed text-mute">
          Colour strength shows educational relevance, not activation. Curves are not nerve tracts or measured signals.
        </p>

        {node.claims.length > 0 && (
          <details className="mt-3 border-t border-anatomy/10 pt-2">
            <summary className="eyebrow cursor-pointer">Evidence for this step</summary>
            <div className="mt-2 space-y-2">
              {node.claims.map((id) => (
                <ClaimNote key={id} id={id} />
              ))}
            </div>
          </details>
        )}
        <details className="mt-2 border-t border-anatomy/10 pt-2">
          <summary className="eyebrow cursor-pointer">Strategies</summary>
          <ul className="mt-2 space-y-2">
            {scenario.strategies.map((s) => (
              <li key={s.title} className="text-[12px] leading-relaxed">
                <strong className="font-medium">{s.title}.</strong> <span className="text-mute">{s.why}</span>
                <ClaimNote id={s.claim} hideText />
              </li>
            ))}
          </ul>
        </details>
        <details className="mt-2 border-t border-anatomy/10 pt-2">
          <summary className="eyebrow cursor-pointer">Limitations</summary>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-[11.5px] leading-relaxed text-mute">
            {scenario.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      </aside>

      <div data-dock="bottom" className="rv-up order-first shrink-0 lg:pointer-events-none lg:absolute lg:bottom-4 lg:left-80 lg:right-4 xl:left-96">
        <div className="glass mx-auto max-w-4xl p-2.5 lg:pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause' : 'Play'}
              disabled={ended}
              className="size-9 shrink-0 rounded-full bg-anatomy text-ink disabled:opacity-40"
            >
              {playing && !ended ? '❚❚' : '▶'}
            </button>
            <button className="chip" aria-label="Previous step" disabled={path.length === 1} onClick={() => back(path.length - 2)}>
              ‹
            </button>
            <button className="chip" aria-label="Next step" disabled={node.choices.length !== 1} onClick={() => take(0)}>
              ›
            </button>
            <button className="chip" disabled={path.length === 1} onClick={() => back(0)}>
              Restart
            </button>
            <ol
              aria-label="Your path"
              ref={(list) => list?.scrollTo({ left: list.scrollWidth })}
              className="scroll-thin flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
            >
              {path.map((id, i) => (
                <li key={i} className="flex shrink-0 items-center gap-1">
                  {i > 0 && <span aria-hidden className="h-px w-3 bg-anatomy/25" />}
                  <button
                    className={`rounded-full border px-2.5 py-1 text-[11.5px] ${i === path.length - 1 ? 'border-select bg-select/10' : 'border-anatomy/15 text-mute'}`}
                    aria-current={i === path.length - 1 ? 'step' : undefined}
                    onClick={() => back(i)}
                  >
                    {current(scenario, [id]).label}
                  </button>
                </li>
              ))}
              {!ended && (
                <li className="flex shrink-0 items-center gap-1">
                  <span aria-hidden className="h-px w-3 bg-anatomy/25" />
                  <span className="rounded-full border border-dashed border-anatomy/30 px-2.5 py-1 text-[11.5px] text-mute">
                    {decision ? `${node.choices.length} ways on` : 'next'}
                  </span>
                </li>
              )}
            </ol>
          </div>
          <p className="mt-1 text-center text-[11px] text-mute">
            {playing && decision ? 'Paused at a decision.' : 'An educational scenario, not a measurement or prediction of brain activity.'}
          </p>
        </div>
      </div>
    </>
  );
}

function Experiment({ scenario }: { scenario: Scenario }) {
  return (
    <aside data-dock="right" className="rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(460px,50vw)] lg:overflow-y-auto">
      <ModeTabs />
      <div className="mt-2">
        <ScenarioPicker />
      </div>
      <p className="mt-3 rounded-lg bg-anatomy/5 p-3 text-[12.5px] leading-relaxed">{scenario.experimentNote}</p>
      {scenario.id === 'sleep' && <SleepHistory />}
      {scenario.experiment && <ExperimentPanel id={scenario.experiment} />}
    </aside>
  );
}

/** Self-reported sleep beside the person's own earlier reaction times. No relation is inferred. */
function SleepHistory() {
  const { days, experiments, saveDay } = useJournal();
  const [hours, setHours] = useState('');
  const runs = experiments.filter((e) => e.experiment === 'reaction' && e.value).slice(-5);
  const value = Number(hours);
  return (
    <details className="mt-3 text-[12.5px]">
      <summary className="cursor-pointer select-none text-accent">My sleep and earlier results (optional)</summary>
      <form
        className="mt-2 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (value > 0 && value <= 24) saveDay({ date: today(), sleepHours: value });
          setHours('');
        }}
      >
        <label className="flex-1 text-mute">
          Hours slept last night
          <input type="number" min="0.5" max="24" step="0.5" value={hours} onChange={(e) => setHours(e.target.value)} className="mt-1 w-full rounded-lg border border-anatomy/15 px-2 py-1.5 text-anatomy" />
        </label>
        <button className="chip" type="submit">
          Save
        </button>
      </form>
      {runs.length ? (
        <table className="mt-2 w-full tabular-nums">
          <thead className="text-left text-mute">
            <tr>
              <th className="font-normal">Date</th>
              <th className="font-normal">Median reaction</th>
              <th className="font-normal">Reported sleep</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => {
              const date = today(new Date(r.at));
              return (
                <tr key={r.at} className="border-t border-anatomy/10">
                  <td className="py-1">{date}</td>
                  <td>{r.value!.ms} ms</td>
                  <td>{days.find((d) => d.date === date)?.sleepHours ?? '–'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <p className="mt-2 text-mute">No saved reaction results yet. Save one from the results screen.</p>
      )}
      <p className="mt-2 text-[11.5px] text-mute">A few runs cannot show that sleep caused a difference; time of day, device and practice vary too.</p>
    </details>
  );
}
