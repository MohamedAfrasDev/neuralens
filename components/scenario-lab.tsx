'use client';

import { useState } from 'react';
import { today, useJournal } from '@/lib/journal';
import { scenarioById, type Scenario } from '@/lib/scenarios';
import { useLab } from '@/lib/store';
import { ExperimentPanel } from './experiment-panel';
import { ModeTabs, ScenarioPicker } from './scenario-parts';
import { Understand } from './understand';

/** Understand and Experiment. Compare has its own full-width layout. */
export function ScenarioLab() {
  const scenarioId = useLab((s) => s.scenarioId);
  const mode = useLab((s) => s.mode);
  const scenario = scenarioById(scenarioId);
  return mode === 'experiment' ? <Experiment key={scenarioId} scenario={scenario} /> : <Understand key={scenarioId} scenario={scenario} />;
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
