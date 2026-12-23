'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { formatRoute, parseRoute } from '@/lib/route';
import { chapterAt, story } from '@/lib/story';
import { MODULES, useLab, type Module } from '@/lib/store';
import { CognitiveLab } from './cognitive-lab';
import { CompareView } from './compare-view';
import { AccountSync } from './account-panel';
import { JournalView } from './journal-view';
import { EvidenceLibrary } from './evidence-library';
import { Explorer } from './explorer';
import { ExplorerToolbar } from './explorer-toolbar';
import { ScenarioLab } from './scenario-lab';
import { Story } from './story';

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

  // One controller for the whole story: the scroll position becomes a chapter position, which the
  // stage turns into a camera, and which decides the chapter, the panel reveal and the lab.
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = { p: 0 };
    let anchors: number[] = [0];
    let max = 1;
    const measure = () => {
      const height = window.innerHeight;
      max = Math.max(1, document.documentElement.scrollHeight - height);
      const sections = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
      anchors = sections.map((el, i) =>
        i === sections.length - 1 ? max : i === 0 ? 0 : el.offsetTop + Math.max(0, (el.offsetHeight - height) / 2),
      );
    };
    const apply = () => {
      const at = chapterAt(state.p * max, anchors, window.innerHeight * 0.2);
      // Less motion: each chapter is a still picture, swapped halfway between.
      story.s = reduced ? Math.round(at) : at;
      const last = anchors.length - 1;
      root.current?.style.setProperty('--reveal', String(Math.min(1, Math.max(0, (story.s - (last - 1)) * 1.4 - 0.4))));
      const { lab, chapter, set } = useLab.getState();
      const next = Math.round(story.s);
      const done = state.p > 0.985;
      if (next !== chapter || done !== lab) set({ chapter: next, lab: done });
    };
    const context = gsap.context(() => {
      gsap.to(state, {
        p: 1,
        ease: 'none',
        onUpdate: apply,
        scrollTrigger: {
          start: 0,
          end: 'max',
          scrub: reduced ? true : 0.5,
          onRefresh: (self) => {
            measure();
            state.p = self.progress;
            apply();
          },
        },
      });
    }, root);
    measure();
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

  /** Skips to a place in the laboratory. */
  function enter(next: Module, hash?: string) {
    const route = hash ? parseRoute(hash) : null;
    useLab.getState().set(route ?? { module: next });
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <main ref={root} style={{ '--reveal': 0 } as React.CSSProperties}>
      <BrainStage />
      <AccountSync />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 max-sm:gap-1 max-sm:px-1.5 md:px-8">
        <button
          aria-label="NeuraLens. Home"
          className={`pointer-events-auto min-h-11 font-serif text-2xl italic tracking-tight ${lab ? 'max-sm:text-lg' : ''}`}
          onClick={() => {
            window.history.replaceState(null, '', window.location.pathname);
            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          }}
        >
          NeuraLens.
        </button>
        <nav aria-label="Main" className="pointer-events-auto flex min-w-0 gap-0.5 max-sm:gap-0 overflow-x-auto text-[12px] [scrollbar-width:none] md:gap-1 md:text-[13px]">
          {MODULES.map(([id, label, long]) => (
            <button
              key={id}
              onClick={() => (lab ? useLab.getState().set({ module: id }) : enter(id))}
              aria-current={lab && current === id ? 'page' : undefined}
              className={`px-2 py-1.5 transition-colors max-sm:px-[3px] max-sm:text-[11px] md:px-3 hover:text-anatomy ${
                lab && current === id ? 'font-medium text-anatomy' : 'text-mute'
              } ${!lab && (id === 'experiments' || id === 'journal') ? 'max-md:hidden' : ''}`}
            >
              {/* The explorer's toolbar shares this row, so the long names wait for a wider window there. */}
              <span className={lab && current === 'explorer' ? '2xl:hidden' : 'xl:hidden'}>{label}</span>
              <span className={`hidden ${lab && current === 'explorer' ? '2xl:inline' : 'xl:inline'}`}>{long}</span>
            </button>
          ))}
        </nav>
        {lab && current !== 'explorer' && (
          <button
            role="switch"
            aria-checked={science}
            onClick={() => useLab.getState().set({ science: !science })}
            className="pointer-events-auto flex min-h-11 shrink-0 items-center gap-2 border border-anatomy/20 bg-panel px-3 text-[13px] max-sm:gap-1 max-sm:px-2"
          >
            <span>
              Science<span className="max-sm:sr-only"> mode</span>
            </span>
            <span className={`font-serif italic ${science ? 'text-accent' : 'text-mute'}`}>{science ? 'on' : 'off'}</span>
          </button>
        )}
        <button
          onClick={() => enter('explorer')}
          className={`pointer-events-auto whitespace-nowrap bg-anatomy px-4 py-2 text-[13px] font-medium text-ink transition-opacity max-sm:hidden ${
            lab ? (current === 'explorer' ? 'invisible' : 'hidden') : ''
          }`}
        >
          Skip intro
        </button>
      </header>

      <Story enter={enter} ready={ready} status={error ? '' : status} />

      {error && (
        <p role="alert" className={`glass fixed left-1/2 z-40 ${lab ? 'bottom-2' : 'top-16'} w-max max-w-[92vw] -translate-x-1/2 px-4 py-2 text-center text-[13px]`}>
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
