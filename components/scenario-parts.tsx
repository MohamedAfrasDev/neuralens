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
    <div className="flex border-b border-anatomy/15" role="group" aria-label="Scenario mode">
      {MODES.map(([id, label]) => (
        <button
          key={id}
          aria-pressed={mode === id}
          onClick={() => set({ mode: id, inspectId: null, activeLink: null, timeline: stopPlayback() })}
          className={`-mb-px min-h-11 flex-1 border-b-2 px-3 font-serif text-[17px] ${mode === id ? 'border-anatomy text-anatomy' : 'border-transparent text-mute hover:text-anatomy'}`}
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
        <button key={s.id} className="chip !py-1" aria-pressed={s.id === scenarioId} onClick={() => pickScenario(s.id)}>
          {s.name}
        </button>
      ))}
    </div>
  );
}

const BASIS = { abstract: 'the paper’s abstract', page: 'the page itself', title: 'the paper’s title only' };

/** A claim with the kind of evidence behind it; the study card opens underneath. */
export function ClaimNote({ id, hideText = false }: { id: string; hideText?: boolean }) {
  const claim = claimById(id);
  const science = useLab((s) => s.science);
  const s = STUDIES[claim.study] as import('@/lib/claims').Study;
  return (
    <details className="text-[12px] leading-relaxed">
      <summary className="min-h-6 cursor-pointer select-none py-0.5">
        {!hideText && <span>{claim.text} </span>}
        <span className="text-[11px] text-accent">
          {EVIDENCE_LABEL[claim.type]} · {s.authors.split(/[,&]/)[0].trim()} {s.year}
        </span>
      </summary>
      <div className="mt-1.5 border-t border-anatomy/15 pt-2">
        {science && claim.science && <p className="mb-2 text-[12.5px]">{claim.science}</p>}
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
        <a className="mt-1 flex min-h-6 items-center text-[11.5px] underline underline-offset-2 hover:text-accent" href={s.doi ? `https://doi.org/${s.doi}` : s.url} target="_blank" rel="noreferrer">
          {s.doi ? `doi.org/${s.doi}` : new URL(s.url!).hostname} ↗
        </a>
        {claim.review && (
          <p className="mt-1 text-[11px] text-mute">
            Checked against {BASIS[claim.review.basis]} on {claim.review.checked}. Not reviewed by an expert.
          </p>
        )}
      </div>
    </details>
  );
}
