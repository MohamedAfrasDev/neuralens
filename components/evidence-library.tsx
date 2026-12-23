'use client';

import { useState } from 'react';
import { CLAIMS } from '@/lib/claims';
import { LIMITATIONS, REFERENCES, type Reference } from '@/lib/evidence';
import { CHECKED } from '@/lib/lifestyle/evidence';
import { CATEGORIES, topicsOf } from '@/lib/lifestyle/topics';
import type { CategoryId } from '@/lib/lifestyle/types';
import { SCENARIOS } from '@/lib/scenarios';
import { ClaimNote } from './scenario-parts';

const TOPICS = ['All', ...new Set(REFERENCES.map((r) => r.topic))] as ('All' | Reference['topic'])[];

/** Every claim a category's lessons rest on, in the order they appear. */
const claimsFor = (id: CategoryId) => [
  ...new Set(topicsOf(id).flatMap((t) => [...t.mechanisms.map((m) => m.claim), ...(t.milestones ?? []).map((m) => m.claim), ...(t.claims ?? [])])),
];

export function EvidenceLibrary() {
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>('All');
  return (
    <aside data-dock="right" className="rv-right glass scroll-thin shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:w-[min(700px,58vw)] lg:overflow-y-auto lg:p-7">
      <div data-enter>
        <h2 className="eyebrow">Evidence Library</h2>
        <h3 className="mt-2 font-serif text-[2.2rem] font-light leading-[1.05]">What this is based on, and where it stops.</h3>
      </div>
      <div data-enter className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
        {TOPICS.map((t) => (
          <button key={t} className="chip" aria-pressed={t === topic} onClick={() => setTopic(t)}>
            {t}
          </button>
        ))}
      </div>
      <ul data-enter className="mt-4 divide-y divide-anatomy/10">
        {REFERENCES.filter((r) => topic === 'All' || r.topic === topic).map((r) => (
          <li key={r.id} className="py-4">
            <p className="eyebrow !text-accent">{r.topic}</p>
            <a
              href={`https://doi.org/${r.doi}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1 block font-serif text-lg leading-snug hover:text-accent"
            >
              {r.title} ↗
            </a>
            <p className="mt-1 text-[12px] text-mute">
              {r.authors} · {r.journal} · {r.year}
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed">{r.takeaway}</p>
          </li>
        ))}
      </ul>
      <section data-enter className="mt-6">
        <h4 className="eyebrow">Scenario Lab claims</h4>
        <p className="mt-1 text-[12px] text-mute">
          Each claim, the kind of evidence behind it, and the study’s design, people and limits. Not reviewed by a domain expert.
        </p>
        {SCENARIOS.map((s) => (
          <details key={s.id} className="border-b border-anatomy/10 py-2">
            <summary className="cursor-pointer select-none text-[13.5px]">{s.name}</summary>
            <div className="mt-2 space-y-2">
              {CLAIMS.filter((c) => c.scenarios.includes(s.id)).map((c) => (
                <ClaimNote key={c.id} id={c.id} />
              ))}
            </div>
          </details>
        ))}
      </section>
      <section data-enter className="mt-6">
        <h4 className="eyebrow">Lifestyle Lab claims</h4>
        <p className="mt-1 text-[12px] text-mute">
          Checked against the source by the makers of NeuraLens on {CHECKED}. Each entry says how much of the source was read.
        </p>
        {CATEGORIES.map((c) => (
          <details key={c.id} className="border-b border-anatomy/10 py-2">
            <summary className="cursor-pointer select-none text-[13.5px]">{c.name}</summary>
            <div className="mt-2 space-y-2">
              {claimsFor(c.id).map((id) => (
                <ClaimNote key={id} id={id} />
              ))}
            </div>
          </details>
        ))}
      </section>
      <section data-enter className="mt-4 border-y border-select/40 py-4">
        <h4 className="eyebrow !text-select">Limitations</h4>
        <ul className="mt-2 list-disc space-y-1.5 pl-4 text-[13px] leading-relaxed">
          {LIMITATIONS.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
      <p data-enter className="mt-4 text-[11.5px] text-mute">
        Geometry and MRI derive from{' '}
        <a className="underline" href="https://brainder.org/brain-for-blender/">
          Brain for Blender
        </a>{' '}
        by A. Winkler,{' '}
        <a className="underline" href="/assets/LICENSE.txt">
          CC BY-SA 3.0
        </a>
        .
      </p>
    </aside>
  );
}
