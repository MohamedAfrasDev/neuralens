'use client';

import { useEffect, useRef } from 'react';
import { GUIDES } from '@/lib/experiment-guides';
import { useLab } from '@/lib/store';
import { ExperimentPanel } from './experiment-panel';

export function CognitiveLab() {
  const id = useLab((s) => s.experimentId);
  const set = useLab((s) => s.set);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (panel.current) panel.current.scrollTop = 0;
  }, [id]);

  return (
    <aside ref={panel} data-dock="right" className="rv-right glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(440px,48vw)] lg:overflow-y-auto">
      <h2 data-enter className="eyebrow">Cognitive Lab</h2>
      <div data-enter className="mt-3 grid grid-cols-3 gap-1.5" role="group" aria-label="Choose an experiment">
        {GUIDES.map((g) => (
          <button key={g.id} className="chip" aria-pressed={g.id === id} onClick={() => set({ experimentId: g.id })}>
            {g.name}
          </button>
        ))}
      </div>
      <ExperimentPanel key={id} id={id} />
    </aside>
  );
}
