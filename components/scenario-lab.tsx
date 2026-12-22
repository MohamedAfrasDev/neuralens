'use client';

import { useEffect, useState } from 'react';
import { structure } from '@/lib/anatomy';
import { REFERENCES } from '@/lib/evidence';
import { SCENARIOS } from '@/lib/scenarios';
import { useLab } from '@/lib/store';

const STAGE_SECONDS = 8;

export function ScenarioLab() {
  const { scenarioId, stage, set, lab } = useLab();
  const [playing, setPlaying] = useState(false);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)!;
  const step = scenario.stages[stage];

  useEffect(() => {
    if (!playing || !lab) return;
    const timer = setTimeout(() => set({ stage: (stage + 1) % scenario.stages.length }), STAGE_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [playing, lab, stage, scenario, set]);

  return (
    <>
      <aside className="rv-left glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:left-4 lg:top-16 lg:w-72 xl:w-88 lg:overflow-y-auto">
        <div data-enter>
          <h2 className="eyebrow">Scenario Lab · Educational simulation</h2>
          <h3 className="mt-2 font-serif text-[2rem] font-light leading-[1.05]">{scenario.headline}</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-mute">{scenario.summary}</p>
        </div>
        <div data-enter className="mt-4 grid grid-cols-2 gap-1.5" role="group" aria-label="Choose a scenario">
          {SCENARIOS.map((s) => (
            <button key={s.id} className="chip" aria-pressed={s.id === scenarioId} onClick={() => set({ scenarioId: s.id, stage: 0 })}>
              {s.name}
            </button>
          ))}
        </div>
        <div data-enter className="mt-6 border-t border-anatomy/10 pt-4" aria-live="polite">
          <p className="eyebrow !text-select">
            Stage {stage + 1} of {scenario.stages.length} · {step.label}
          </p>
          <h4 className="mt-2 font-serif text-2xl font-light">{step.title}</h4>
          <p className="mt-2 text-[14px] leading-relaxed">{step.text}</p>
        </div>
      </aside>

      <aside className="rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:right-4 lg:top-16 lg:max-h-[calc(100%-13rem)] lg:w-60 xl:w-68 lg:overflow-y-auto">
        <h2 data-enter className="eyebrow">Explore connected regions</h2>
        <ul className="mt-2 space-y-3">
          {step.structures.map((id) => (
            <li key={id} data-enter className="border-l-2 border-select pl-3">
              <p className="text-[13.5px]">{structure(id).name}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-mute">{structure(id).about}</p>
            </li>
          ))}
        </ul>
        <details className="mt-4 text-[12px]">
          <summary className="cursor-pointer text-mute">Sources for this scenario</summary>
          <ul className="mt-2 space-y-1.5">
            {REFERENCES.filter((r) => scenario.sources.includes(r.id)).map((r) => (
              <li key={r.id}>
                <a className="underline decoration-anatomy/30 hover:text-accent" href={`https://doi.org/${r.doi}`} target="_blank" rel="noreferrer">
                  {r.authors} ({r.year})
                </a>
              </li>
            ))}
          </ul>
        </details>
      </aside>

      <div className="rv-up order-first shrink-0 lg:pointer-events-none lg:absolute lg:bottom-4 lg:left-80 lg:right-4 xl:left-96">
        <div data-enter className="glass mx-auto max-w-3xl p-3 lg:pointer-events-auto">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause the walkthrough' : 'Play the walkthrough'}
              className="size-10 shrink-0 rounded-full bg-anatomy text-ink"
            >
              {playing ? '❚❚' : '▶'}
            </button>
            <ol className="grid flex-1 grid-cols-4 gap-1.5">
              {scenario.stages.map((s, i) => (
                <li key={s.label}>
                  <button onClick={() => set({ stage: i })} aria-current={i === stage ? 'step' : undefined} className="w-full py-1.5 text-left">
                    <span className="block h-0.5 overflow-hidden rounded bg-anatomy/15">
                      <span
                        key={`${scenarioId}-${stage}-${playing}`}
                        className={`block h-full origin-left bg-select ${i > stage ? 'scale-x-0' : ''}`}
                        style={i === stage && playing ? { animation: `fill ${STAGE_SECONDS}s linear both` } : undefined}
                      />
                    </span>
                    <span className={`mt-1.5 block truncate text-[12px] ${i === stage ? '' : 'text-mute'}`}>{s.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-1 text-center text-[11px] text-mute">
            Explanatory stages, not a measurement or prediction of brain activity.
          </p>
        </div>
      </div>
    </>
  );
}
