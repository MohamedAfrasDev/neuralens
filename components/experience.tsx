'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatRoute, parseRoute } from '@/lib/route';
import { MODULES, useLab, type Module } from '@/lib/store';
import { CognitiveLab } from './cognitive-lab';
import { CompareView } from './compare-view';
import { JournalView } from './journal-view';
import { EvidenceLibrary } from './evidence-library';
import { Explorer } from './explorer';
import { ExplorerToolbar } from './explorer-toolbar';
import { ScenarioLab } from './scenario-lab';

// WebGL only, so never rendered on the server.
const BrainStage = dynamic(() => import('./brain-stage'), { ssr: false });

const VIEWS: Record<Module, () => React.ReactNode> = {
  explorer: Explorer,
  scenarios: ScenarioLab,
  experiments: CognitiveLab,
  research: EvidenceLibrary,
  journal: JournalView,
};

export function Experience() {
  const root = useRef<HTMLElement>(null);
  const lab = useLab((s) => s.lab);
  const current = useLab((s) => s.module);
  const ready = useLab((s) => s.report !== null);
  const status = useLab((s) => s.status);
  const error = useLab((s) => s.error);
  const View = VIEWS[current];
  const science = useLab((s) => s.science);
  const comparing = useLab((s) => s.module === 'scenarios' && s.mode === 'compare');

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        onUpdate() {
          const done = this.progress() > 0.985;
          if (done !== useLab.getState().lab) useLab.getState().set({ lab: done });
        },
      });
      timeline
        .to('[data-hero]', { autoAlpha: 0, y: -60, duration: 0.18 }, 0.12)
        .to('[data-cue]', { autoAlpha: 0, duration: 0.05 }, 0.02)
        .fromTo('[data-line="1"]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.3)
        .to('[data-line="1"]', { autoAlpha: 0, y: -40, duration: 0.08 }, 0.46)
        .fromTo('[data-line="2"]', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.08 }, 0.55)
        .to('[data-line="2"]', { autoAlpha: 0, y: -40, duration: 0.08 }, 0.72)
        .fromTo(root.current, { '--reveal': 0 }, { '--reveal': 1, duration: 0.2 }, 0.78)
        .to({}, { duration: 0.02 }, 0.98);
    }, root);
    // The story's height follows the viewport, so a resize would otherwise drop the user out of the lab.
    const stay = () => {
      if (useLab.getState().lab) window.scrollTo(0, document.documentElement.scrollHeight);
    };
    ScrollTrigger.addEventListener('refreshInit', stay);
    window.addEventListener('resize', stay);
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', stay);
      window.removeEventListener('resize', stay);
      context.revert();
    };
  }, []);

  // A link with a hash opens that place in the laboratory, and the address follows the person around.
  useEffect(() => {
    const open = () => {
      const route = parseRoute(window.location.hash);
      if (!route) return;
      useLab.getState().set(route);
      window.scrollTo(0, document.documentElement.scrollHeight);
    };
    open();
    window.addEventListener('hashchange', open);
    const stop = useLab.subscribe((s) => {
      // Nothing is written while the introduction is still showing.
      const hash = s.lab ? formatRoute(s) : null;
      if (hash && hash !== window.location.hash) window.history.replaceState(null, '', hash);
    });
    return () => {
      window.removeEventListener('hashchange', open);
      stop();
    };
  }, []);

  // Each module's panels enter in sequence.
  useEffect(() => {
    const context = gsap.context(() => {
      gsap.from('[data-enter]', { opacity: 0, y: 18, duration: 0.5, stagger: 0.07, ease: 'power2.out', clearProps: 'all' });
    }, root);
    return () => context.revert();
  }, [current]);

  function enter(next?: Module) {
    if (next) useLab.getState().set({ module: next });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <main ref={root} style={{ '--reveal': 0 } as React.CSSProperties}>
      <div id="story" className="h-[450vh]" aria-hidden />

      <BrainStage />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 max-sm:gap-1 max-sm:px-2 md:px-8">
        <button
          className={`pointer-events-auto font-serif text-2xl italic tracking-tight ${lab ? 'max-sm:sr-only' : ''}`}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          Neuro.
        </button>
        <nav aria-label="Main" className="pointer-events-auto flex min-w-0 gap-0.5 max-sm:gap-0 overflow-x-auto text-[12px] [scrollbar-width:none] md:gap-1 md:text-[13px]">
          {MODULES.map(([id, label]) => (
            <button
              key={id}
              onClick={() => (lab ? useLab.getState().set({ module: id }) : enter(id))}
              aria-current={lab && current === id ? 'page' : undefined}
              className={`rounded-full px-2 py-1.5 transition-colors max-sm:px-[3px] max-sm:text-[11px] md:px-3 hover:text-anatomy ${
                lab && current === id ? 'bg-anatomy/10 text-anatomy' : 'text-mute'
              } ${!lab && (id === 'experiments' || id === 'journal') ? 'max-md:hidden' : ''}`}
            >
              {!lab && id === 'explorer' ? 'Explore' : label}
            </button>
          ))}
        </nav>
        {lab && current !== 'explorer' && (
          <button
            role="switch"
            aria-checked={science}
            onClick={() => useLab.getState().set({ science: !science })}
            className="pointer-events-auto flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-anatomy/20 bg-panel/80 px-3 text-[13px] max-sm:gap-1 max-sm:px-2"
          >
            <span aria-hidden>🔬</span>
            <span className="max-sm:sr-only">Science mode</span>
            <span className={`rounded-full px-1.5 text-[11px] ${science ? 'bg-accent text-white' : 'bg-anatomy/10'}`}>{science ? 'On' : 'Off'}</span>
          </button>
        )}
        <button
          onClick={() => enter('explorer')}
          className={`pointer-events-auto whitespace-nowrap rounded-full bg-anatomy px-4 py-2 text-[13px] font-medium text-ink transition-opacity max-sm:hidden ${
            lab ? (current === 'explorer' ? 'invisible' : 'hidden') : ''
          }`}
        >
          Explore brain
        </button>
      </header>

      <section
        data-hero
        className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center bg-gradient-to-t from-ink via-ink/75 to-transparent px-6 pb-16 pt-32 text-center"
      >
        <h1 className="max-w-4xl text-balance font-serif text-[clamp(2.5rem,6.4vw,5.75rem)] font-light leading-[0.98] tracking-[-0.02em]">
          Understand the brain behind <em className="text-select">your behavior.</em>
        </h1>
        <p className="mt-5 max-w-md text-balance text-[15px] leading-relaxed text-mute">
          Explore the neuroscience behind your everyday thoughts, habits and decisions.
        </p>
      </section>
      <p data-cue className="eyebrow pointer-events-none fixed inset-x-0 bottom-5 z-10 text-center motion-safe:animate-pulse">
        {error ? '' : ready ? 'Scroll to explore' : `${status}…`}
      </p>

      {[
        ['1', 'Every habit has a biology.', 'Attention, reward and control are processes you can learn about.'],
        ['2', '102 regions. One connected system.', 'Nothing here works alone. Turn it, cut it open, ask what it does.'],
      ].map(([n, title, text]) => (
        <div
          key={n}
          data-line={n}
          className="pointer-events-none invisible fixed inset-x-0 bottom-[9vh] z-10 px-6 text-center [text-shadow:0_2px_24px_#f3f1ec]"
        >
          <p className="font-serif text-[clamp(1.8rem,3.6vw,3.2rem)] font-light">{title}</p>
          <p className="mt-2 text-sm text-mute">{text}</p>
        </div>
      ))}

      {error && (
        <p role="alert" className="glass fixed bottom-2 left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 px-4 py-2 text-center text-[13px]">
          The 3D brain picture cannot be shown on this device. Everything it shows is also written out in words.
          <span className="block text-[11.5px] text-mute">{error}</span>
        </p>
      )}

      {/* Only while the interactive explorer is open. */}
      {lab && current === 'explorer' && <ExplorerToolbar />}

      {/* On small screens this is a bottom sheet; from md up the panels place themselves. */}
      <div
        inert={!lab}
        className={`pointer-events-none fixed inset-0 z-20 ${lab ? '' : 'max-lg:invisible'}`}
      >
        {comparing ? (
          <CompareView />
        ) : (
        <div
          key={current}
          className={`rv-up scroll-thin absolute inset-x-0 bottom-0 flex h-[50%] flex-col gap-3 [@media(max-height:520px)]:h-[75%] overflow-y-auto overflow-x-hidden p-3 lg:contents ${
            lab ? 'pointer-events-auto' : ''
          }`}
        >
          <View />
        </div>
        )}
      </div>
    </main>
  );
}
