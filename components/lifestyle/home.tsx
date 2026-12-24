'use client';

import { useState } from 'react';
import { CATEGORIES } from '@/lib/lifestyle/topics';
import type { CategoryId } from '@/lib/lifestyle/types';
import { useLife } from '@/lib/lifestyle/store';
import { CATEGORY_ICON, LifeIcon, Plate } from './life-icon';
import { goTo, right, useBrain } from './parts';

/** The way in: a question, eight chapters and two longer journeys. */
export function LifestyleHome() {
  const [preview, setPreview] = useState<CategoryId | null>(null);
  const plan = useLife((s) => s.plan);
  const chosen = CATEGORIES.find((c) => c.id === preview);
  useBrain(chosen?.visual ?? null);
  const extra = [
    { page: 'plan', icon: 'route', title: plan ? 'Open your lifestyle plan' : 'Build a personal lifestyle plan', text: 'Choose small things to try.' },
  ] as const;
  return (
    <>
      <section data-dock="left" data-enter className="rv-left glass shrink-0 p-5 lg:pointer-events-auto lg:absolute lg:left-4 lg:top-16 lg:w-[min(340px,30vw)]">
        <p className="eyebrow">Lifestyle Lab</p>
        <h1 className="mt-2 font-serif text-[clamp(1.8rem,2.6vw,2.6rem)] font-light leading-[1.05]">How does your everyday life affect your brain?</h1>
        <p className="mt-3 text-[15.5px] leading-relaxed">Pick something you do every day. See which parts of the brain it is about, and what research can and cannot tell us.</p>
        <button onClick={() => goTo('day')} className="mt-4 flex w-full items-center gap-3 bg-anatomy p-3 text-left text-ink hover:bg-accent">
          <LifeIcon name="sun" className="size-7 shrink-0" />
          <span><span className="block text-[12px] uppercase tracking-wide opacity-80">Start here</span><span className="block font-serif text-[21px] leading-tight">Explore a day in your brain ›</span><span className="block text-[13px] opacity-90">Play 24 hours. Open any activity to learn what it involves.</span></span>
        </button>
        <p className="mt-2 text-[13px] text-mute">Or pick a chapter, and try things out.</p>
        <div className="mt-3">
          {extra.map((e) => (
            <button key={e.page} onClick={() => goTo(e.page)} className="group flex w-full items-center gap-3 border-t border-anatomy/20 py-3 text-left">
              <LifeIcon name={e.icon} className="size-6" />
              <span><span className="block font-serif text-[19px] leading-tight group-hover:text-accent">{e.title} ›</span><span className="text-[13px] text-mute">{e.text}</span></span>
            </button>
          ))}
          <div className="grid grid-cols-2 gap-1.5 border-t border-anatomy/20 pt-3">
            <button className="chip" onClick={() => goTo('compare')}>Compare two days</button>
            <button className="chip" onClick={() => goTo('progress')}>Your records</button>
          </div>
        </div>
      </section>
      <nav data-dock="right" data-enter aria-label="Lifestyle chapters" className={`${right} lg:!bottom-auto lg:max-h-[calc(100%-5rem)] lg:w-[min(340px,30vw)]`}>
        <ul onMouseLeave={() => setPreview(null)}>
          {CATEGORIES.map((c, i) => (
            <li key={c.id} className={i ? 'border-t border-anatomy/15' : ''}>
              <button onClick={() => goTo(c.id)} onMouseEnter={() => setPreview(c.id)} onFocus={() => setPreview(c.id)} className="group flex w-full items-center gap-3 py-2.5 text-left">
                <Plate name={CATEGORY_ICON[c.id]} className="size-11" />
                <span><span className="block font-serif text-[21px] leading-tight group-hover:text-accent">{c.name}</span><span className="block text-[13px] leading-snug text-mute">{c.short}</span></span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-2 border-t border-anatomy/15 pt-2 text-[12.5px] leading-relaxed text-mute">For learning, not for medical advice. No account needed. Nothing you do is sent anywhere unless you sign in to an optional account.</p>
      </nav>
    </>
  );
}
