'use client';

/**
 * A scenario told as a story: what is happening, in plain words, and one thing to do next. The
 * science is one tap away, or always shown in Science mode.
 */
import { useEffect, useState } from 'react';
import { structure } from '@/lib/anatomy';
import { duration } from '@/lib/compare';
import { choose, current, rewind, tally, validPath } from '@/lib/graph';
import { labelOf, PARTS } from '@/lib/part-info';
import { AREAS, chapters, ENDING, LINKS, plainStep } from '@/lib/plain';
import { ANCHORS, RELATIONS } from '@/lib/relations';
import { TASK_LABEL, type Scenario } from '@/lib/scenarios';
import { useLab } from '@/lib/store';
import { ReadAloud } from './read-aloud';
import { SceneCard } from './scene-card';
import { ClaimNote, ModeTabs, ScenarioPicker } from './scenario-parts';
import { Icon } from './icons';

const STEP_SECONDS = 8;
const more = 'border-t border-anatomy/10 pt-1';
const summary = 'flex min-h-11 cursor-pointer select-none items-center text-[13px] font-medium text-accent';

export function Understand({ scenario }: { scenario: Scenario }) {
  const { paths, ownPatterns, set, lab, inspectId, network, activeLink, cortex, regions, science, visual } = useLab();
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [said, setSaid] = useState<{ label: string; text: string; claim?: string } | null>(null);
  const path = validPath(scenario, paths[scenario.id]);
  const node = current(scenario, path);
  const step = plainStep(scenario.id, node.id);
  const decision = node.choices.length > 1;
  const ended = node.choices.length === 0;
  const { time, switches } = tally(scenario, path);
  const story = chapters(scenario, path);

  const move = (next: string[]) => {
    setOpen(null);
    set({ paths: { ...useLab.getState().paths, [scenario.id]: next }, inspectId: null, activeLink: null });
  };
  const take = (i: number) => {
    const choice = node.choices[i];
    setSaid({ label: choice.label, text: choice.consequence, claim: choice.claim });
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
      setSaid({ label: node.choices[0].label, text: node.choices[0].consequence, claim: node.choices[0].claim });
      set({ paths: { ...useLab.getState().paths, [scenario.id]: choose(scenario, path, 0) }, inspectId: null, activeLink: null });
    }, STEP_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [running, node, path, scenario, set]);

  /** The path just walked beside whichever example differs from it most. */
  const compare = () => {
    const difference = (other: string[]) => other.filter((id) => !path.includes(id)).length + path.filter((id) => !other.includes(id)).length;
    const { a, b } = scenario.patterns;
    const other = difference(a.path) >= difference(b.path) ? a.path : b.path;
    set({ ownPatterns: { ...ownPatterns, [scenario.id]: { a: path, b: other } }, mode: 'compare', inspectId: null });
    set({ timeline: { ...useLab.getState().timeline, view: 'session', position: 0, playing: false } });
  };

  const inspected = inspectId ? { name: regions.find((r) => r.id === inspectId)?.name ?? inspectId, info: PARTS[labelOf(inspectId)] } : null;
  const areas = [...node.primary.map((id) => [id, true] as const), ...node.supporting.map((id) => [id, false] as const)];
  const spoken = `${step.headline}. ${step.simple} ${node.primary.map((id) => AREAS[id].role).join(' ')}`;
  const stat = (value: string, label: string) => (
    <div className="border-t border-anatomy/15 pt-1.5">
      <dd className="font-serif text-2xl tabular-nums leading-tight">{value}</dd>
      <dt className="text-[12px] text-mute">{label}</dt>
    </div>
  );
  // The two kinds of time each story is about.
  const own = scenario.id === 'sleep' ? 'sleep' : scenario.nodes.find((n) => n.id === scenario.start)!.task;
  const aside = scenario.id === 'switching' || scenario.id === 'focus' ? 'message' : 'phone';
  const total = Object.values(time).reduce((sum, m) => sum + (m ?? 0), 0);

  return (
    <>
      <aside data-dock="left" aria-label="The story" className="rv-left glass flex shrink-0 flex-col lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-4 lg:top-16 lg:w-80 xl:w-96">
        <div className="space-y-2 border-b border-anatomy/10 p-3 max-lg:order-last max-lg:border-t">
          <ModeTabs />
          <ScenarioPicker />
        </div>
        <div className="scroll-thin flex min-h-0 flex-1 flex-col gap-2.5 p-3 lg:overflow-y-auto" aria-live="polite">
          {ended ? (
            <>
              <h3 className="font-serif text-[1.75rem] font-light leading-tight">{ENDING[scenario.id]}</h3>
              <dl className="grid grid-cols-2 gap-1.5">
                {stat(duration(time[own] ?? 0), TASK_LABEL[own])}
                {stat(duration(time[aside] ?? 0), TASK_LABEL[aside])}
                {stat(String(switches), switches === 1 ? 'Change of task' : 'Changes of task')}
                {stat(duration(total), 'Total time')}
              </dl>
              <p className="text-[12px] text-mute">Pretend story times, not measurements of you.</p>
            </>
          ) : (
            <>
              {said && (
                <p className="rounded-lg border-l-2 border-select bg-anatomy/5 px-3 py-2 text-[14px] leading-snug">
                  <span className="block text-[12px] text-mute">You chose: {said.label}</span>
                  {said.text}
                </p>
              )}
              <h3 className="font-serif text-[1.75rem] font-light leading-tight">{step.headline}</h3>
              <p className="text-[15px] leading-relaxed">{step.simple}</p>
              <div className="max-lg:hidden">
                <SceneCard key={`${node.id}-${path.length}`} scene={node.scene} />
              </div>
              <details className={more} open={science || undefined}>
                <summary className={summary}>Why does this happen?</summary>
                <div className="space-y-2 pb-1 text-[13px] leading-relaxed">
                  <p>{node.text}</p>
                  <p className="text-[12px] text-mute">A story of what can happen, not what must. Your own brain is not being measured.</p>
                  {said?.claim && <ClaimNote id={said.claim} hideText />}
                </div>
              </details>
              <ReadAloud key={`${node.id}-${path.length}-voice`} text={spoken} />
            </>
          )}
        </div>
        <div className="border-t border-anatomy/10 p-3">
          {ended ? (
            <div className="space-y-1.5">
              <button className="min-h-12 w-full bg-anatomy px-5 text-[15px] font-medium text-ink hover:bg-accent" onClick={compare}>
                Compare with another choice
              </button>
              <div className="flex flex-wrap justify-center gap-x-4 text-[13px] text-accent">
                <button className="min-h-11 underline" onClick={() => back(0)}>
                  Try another path
                </button>
                <button className="min-h-11 underline" onClick={() => set({ science: true })}>
                  Explore the science
                </button>
                {scenario.experiment && (
                  <button className="min-h-11 underline" onClick={() => set({ mode: 'experiment', inspectId: null })}>
                    Try the related experiment
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <p className="mb-1.5 text-[14px] font-medium">{decision ? (step.ask ?? 'What would you do?') : 'What happens next?'}</p>
              <div className="space-y-1.5">
                {node.choices.map((c, i) => (
                  <button key={c.label} className="chip w-full !text-left !text-[14px]" onClick={() => take(i)}>
                    {c.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        {!ended && (
          <div className="p-3 lg:hidden">
            <SceneCard key={`${node.id}-${path.length}-small`} scene={node.scene} />
          </div>
        )}
      </aside>

      <div data-dock="bottom" data-lift className="rv-up shrink-0 lg:pointer-events-none lg:absolute lg:bottom-4 lg:left-[22rem] lg:right-4 xl:left-[26rem]">
        <nav aria-label="Story timeline" className="glass mx-auto max-w-4xl p-2 lg:pointer-events-auto">
          {open !== null && story[open]?.steps.length > 1 && (
            <ol aria-label={`Steps in ${story[open].title}`} className="mb-1.5 flex flex-wrap gap-1 border-b border-anatomy/10 pb-1.5">
              {story[open].steps.map((i) => (
                <li key={i}>
                  <button className="chip" aria-current={i === path.length - 1 ? 'step' : undefined} onClick={() => back(i)}>
                    {i + 1}. {plainStep(scenario.id, path[i]).headline}
                  </button>
                </li>
              ))}
            </ol>
          )}
          <ol className="flex flex-wrap items-center gap-1">
            {story.map((c, i) => {
              const here = i === story.length - 1;
              const many = c.steps.length > 1;
              return (
                <li key={c.steps[0]} className="flex items-center gap-1">
                  {i > 0 && <span aria-hidden className="text-mute">›</span>}
                  <button
                    className={`min-h-11 border-b-2 px-2 text-[13px] ${here ? 'border-select font-semibold' : 'border-transparent text-mute hover:text-anatomy'}`}
                    aria-current={here ? 'step' : undefined}
                    aria-expanded={many ? open === i : undefined}
                    onClick={() => (many ? setOpen(open === i ? null : i) : back(c.steps[0]))}
                  >
                    {c.title}
                    {many && ` · ${c.steps.length} steps`}
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-1.5 flex items-center justify-center gap-1.5">
            <button onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause story' : 'Play story'} disabled={ended} className="grid size-11 place-items-center bg-anatomy text-ink disabled:opacity-40">
              <Icon name={playing && !ended ? 'pause' : 'play'} className="size-4" />
            </button>
            <button className="chip" disabled={path.length === 1} onClick={() => back(path.length - 2)}>
              ‹ Back
            </button>
            <button className="chip" disabled={node.choices.length !== 1} onClick={() => take(0)}>
              Next ›
            </button>
            <button className="chip" disabled={path.length === 1} onClick={() => back(0)}>
              Restart
            </button>
          </div>
          {playing && decision && <p className="mt-1 text-center text-[12px] text-mute">Paused so you can choose.</p>}
        </nav>
      </div>

      <aside data-dock="right" aria-label="Brain areas in this moment" className="rv-right glass scroll-thin shrink-0 p-3 lg:pointer-events-auto lg:absolute lg:right-4 lg:top-16 lg:max-h-[calc(100%-13rem)] lg:w-64 lg:overflow-y-auto xl:w-72">
        <h2 className="font-serif text-lg font-light">Brain areas involved</h2>
        <ul className="mt-1.5 space-y-1.5">
          {areas.map(([id, main]) => (
            <li key={id}>
              <button
                className="w-full border-t border-anatomy/15 py-2 text-left"
                onClick={() => set({ inspectId: structure(id).ids[0] })}
              >
                <span className="block text-[14px] font-semibold">
                  {AREAS[id].tag}
                  {!main && <span className="ml-1.5 text-[11.5px] font-normal text-mute">also helping</span>}
                </span>
                <span className="block text-[13px] leading-snug">{AREAS[id].role}</span>
                {science && <span className="block text-[11.5px] text-mute">{structure(id).name}</span>}
              </button>
            </li>
          ))}
        </ul>
        {inspected?.info && (
          <div className="mt-2 border-t border-anatomy/15 pt-2.5" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium">{inspected.name}</p>
              <button className="min-h-11 text-[12px] text-accent underline" onClick={() => set({ inspectId: null })}>
                Close
              </button>
            </div>
            <p className="text-[12.5px] leading-relaxed">{inspected.info.what}</p>
          </div>
        )}

        {node.relations.length > 0 && network && (
          <>
            <h3 className="mb-1.5 mt-3 text-[13px] font-semibold">Working together</h3>
            <ul className="space-y-1.5">
              {node.relations.map((id) => {
                const r = RELATIONS[id];
                return (
                  <li key={id}>
                    <button className="chip w-full !text-left" aria-pressed={activeLink === id} aria-expanded={activeLink === id} onClick={() => set({ activeLink: activeLink === id ? null : id })}>
                      <span aria-hidden className={`mr-2 inline-block h-0.5 w-4 align-middle ${activeLink === id ? 'bg-select' : 'bg-accent'}`} />
                      {LINKS[id].name}
                    </button>
                    {activeLink === id && (
                      <div className="mt-1 space-y-1 px-1 text-[12.5px] leading-relaxed">
                        <p>{LINKS[id].simple}</p>
                        <p className="text-[11.5px] text-mute">{visual === '3d' ? 'The line is a drawing of an idea. It is not a nerve or a signal.' : 'This is an idea about areas working together. The joining line is only drawn in 3D.'}</p>
                        <details open={science || undefined}>
                          <summary className={summary}>Learn the science</summary>
                          <div className="space-y-1 text-[12px]">
                            <p>
                              <strong>{r.label}.</strong> {r.meaning}
                            </p>
                            <p className="text-mute">
                              {ANCHORS[r.from].note} {ANCHORS[r.to].note}
                            </p>
                            <p className="text-mute">Limit: {r.limit}</p>
                            <ClaimNote id={r.claim} hideText />
                          </div>
                        </details>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}

        <p className="mt-2 text-[11.5px] leading-relaxed text-mute">These areas help with many things. Colour shows what the story is about, not brain activity.</p>

        <div className="mt-2">
          {science && node.claims.length > 0 && (
            <details className={more}>
              <summary className={summary}>Research for this step</summary>
              <div className="space-y-2 pb-1">
                {node.claims.map((id) => (
                  <ClaimNote key={id} id={id} />
                ))}
              </div>
            </details>
          )}
          <details className={more}>
            <summary className={summary}>Things you could try</summary>
            <ul className="space-y-2 pb-1">
              {scenario.strategies.map((s) => (
                <li key={s.title} className="text-[12.5px] leading-relaxed">
                  <strong className="font-medium">{s.title}.</strong> <span className="text-mute">{s.why}</span>
                  {science && <ClaimNote id={s.claim} hideText />}
                </li>
              ))}
            </ul>
          </details>
          <details className={more}>
            <summary className={summary}>What this cannot tell you</summary>
            <ul className="list-disc space-y-1 pb-1 pl-4 text-[12px] leading-relaxed text-mute">
              {scenario.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </details>
          {/* Illustrations are fixed pictures, so these would do nothing there. */}
          {visual === '3d' && (
            <details className={more}>
              <summary className={summary}>View settings</summary>
              <div className="pb-1">
                <label className="flex min-h-11 items-center gap-2 text-[13px]">
                  <input type="checkbox" className="size-5" checked={network} onChange={(e) => set({ network: e.target.checked })} />
                  Show the joining lines
                </label>
                <label className="block text-[13px]">
                  <span className="flex justify-between text-mute">
                    Outer brain <span className="tabular-nums">{cortex === null ? 'chosen for you' : `${Math.round(cortex * 100)}% solid`}</span>
                  </span>
                  <input type="range" className="h-11 w-full" min={0.04} max={1} step={0.02} value={cortex ?? 0.14} onChange={(e) => set({ cortex: Number(e.target.value) })} />
                </label>
                {cortex !== null && (
                  <button className="chip" onClick={() => set({ cortex: null })}>
                    Reset
                  </button>
                )}
              </div>
            </details>
          )}
        </div>
      </aside>
    </>
  );
}
