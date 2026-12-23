'use client';

import { claimById, EVIDENCE_LABEL, STUDIES } from '@/lib/claims';
import { SCENARIOS } from '@/lib/scenarios';
import { useLab, type ScenarioMode } from '@/lib/store';

const MODES: [ScenarioMode, string][] = [
  ['understand', 'Understand'],
  ['compare', 'Compare'],
  ['experiment', 'Experiment'],
];

const stopPlayback = () => ({ ...useLab.getState().timeline, playing: false });

export function ModeTabs() {
  const mode = useLab((s) => s.mode);
  const set = useLab((s) => s.set);
  return (
    <div className="flex gap-1 rounded-full bg-anatomy/5 p-1" role="group" aria-label="Scenario mode">
      {MODES.map(([id, label]) => (
        <button
          key={id}
          aria-pressed={mode === id}
          onClick={() => set({ mode: id, inspectId: null, activeLink: null, timeline: stopPlayback() })}
          className={`flex-1 rounded-full px-3 py-1.5 text-[12px] ${mode === id ? 'bg-anatomy text-ink' : 'text-mute hover:text-anatomy'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export const pickScenario = (id: string) =>
  useLab.getState().set({ scenarioId: id, inspectId: null, activeLink: null, timeline: { ...stopPlayback(), position: 0 } });

export function ScenarioPicker() {
  const scenarioId = useLab((s) => s.scenarioId);
  return (
    <div className="grid grid-cols-2 gap-1" role="group" aria-label="Choose a scenario">
      {SCENARIOS.map((s) => (
        <button key={s.id} className="chip !min-h-0 !py-1.5" aria-pressed={s.id === scenarioId} onClick={() => pickScenario(s.id)}>
          {s.name}
        </button>
      ))}
    </div>
  );
}

/** A claim with the kind of evidence behind it; the study card opens underneath. */
export function ClaimNote({ id, hideText = false }: { id: string; hideText?: boolean }) {
  const claim = claimById(id);
  const s = STUDIES[claim.study] as import('@/lib/claims').Study;
  return (
    <details className="text-[12px] leading-relaxed">
      <summary className="cursor-pointer select-none">
        {!hideText && <span>{claim.text} </span>}
        <span className="whitespace-nowrap text-[11px] text-accent">
          {EVIDENCE_LABEL[claim.type]} · {s.authors.split(/[,&]/)[0].trim()} {s.year}
        </span>
      </summary>
      <div className="mt-1.5 rounded-lg border border-accent/25 bg-panel p-2.5">
        <p className="font-serif text-[13.5px] leading-snug">{s.title}</p>
        <p className="mt-0.5 text-[11px] text-mute">
          {s.authors} · {s.year} · {s.journal}
        </p>
        <dl className="mt-1.5 space-y-1 text-[11.5px] text-mute">
          {(
            [
              ['Design', s.design],
              ['Who', s.population],
              ['What changed', s.intervention],
              ['Measured', s.outcomes],
              ['Found', s.findings],
              ['Limits', s.limitations],
              ['Measured at', s.interval],
            ] as const
          ).map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <dt className="inline font-medium text-anatomy">{label}: </dt>
                  <dd className="inline">{value}</dd>
                </div>
              ),
          )}
        </dl>
        <a className="mt-1.5 block text-[11.5px] underline underline-offset-2 hover:text-accent" href={`https://doi.org/${s.doi}`} target="_blank" rel="noreferrer">
          doi.org/{s.doi} ↗
        </a>
      </div>
    </details>
  );
}
