'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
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
import { Explorer, chooseFunction } from './explorer';
import { PathBar } from './learning-paths';
import { Loader } from './loader';
import { ExplorerToolbar } from './explorer-toolbar';
import { ScenarioLab } from './scenario-lab';
import { pickScenario } from './scenario-parts';
import { Icon } from './icons';
import { Story } from './story';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

// WebGL only, so never rendered on the server.
const BrainStage = dynamic(() => import('./brain-stage'), { ssr: false });

// Few visits open it, and it carries a lot of lesson text, so it arrives only when asked for.
const LifestyleLab = dynamic(() => import('./lifestyle/lifestyle-lab'), {
  ssr: false,
  loading: () => <p role="status" className="glass w-fit p-4 text-[14px] lg:absolute lg:left-4 lg:top-16">Opening the Lifestyle Lab…</p>,
});

const VIEWS: Record<Module, React.ComponentType> = {
  explorer: Explorer,
  scenarios: ScenarioLab,
  lifestyle: LifestyleLab,
  experiments: CognitiveLab,
  research: EvidenceLibrary,
  journal: JournalView,
};

/** Every section by name, for windows too narrow to show them in a row. */
function SmallMenu({ current, go, wide }: { current: Module | null; go: (id: Module) => void; wide: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={`pointer-events-auto flex min-h-11 items-center gap-1.5 border border-anatomy/20 bg-panel px-3 text-[13px] ${wide ? 'sm:mr-auto min-[1360px]:hidden' : 'lg:hidden'}`}>
        <span className="sr-only">Menu. </span>
        {MODULES.find(([id]) => id === current)?.[2] ?? 'Menu'}
        <Icon name="chevron" className="size-3.5" />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} collisionPadding={8} className="w-60 p-1">
        <nav aria-label="Main">
          {MODULES.map(([id, , long]) => (
            <button key={id} aria-current={current === id ? 'page' : undefined} className={`flex min-h-11 w-full items-center px-3 text-left text-[15px] hover:bg-anatomy/10 ${current === id ? 'font-semibold' : ''}`} onClick={() => { setOpen(false); go(id); }}>
              {long}
            </button>
          ))}
        </nav>
      </PopoverContent>
    </Popover>
  );
}

export function Experience() {
  const root = useRef<HTMLElement>(null);
  const lab = useLab((s) => s.lab);
  const current = useLab((s) => s.module);
  const ready = useLab((s) => s.report !== null || s.visual !== '3d');
  const status = useLab((s) => s.status);
  const visual = useLab((s) => s.visual);
  const View = VIEWS[current];
  const science = useLab((s) => s.science);
  const comparing = useLab((s) => s.module === 'scenarios' && s.mode === 'compare');
  const comparingDays = useLab((s) => s.module === 'lifestyle' && s.lifePage === 'compare');
  // Food lessons are workspaces with their own centre, so the small-screen sheet takes the whole window.
  const workspace = useLab((s) => s.module === 'lifestyle' && (s.lifePage === 'eat' || s.lifePage === 'progress'));
  const go = (id: Module) => (lab ? useLab.getState().set({ module: id }) : enter(id));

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
    /** Set while the address is driving the app, so following it does not add to the history. */
    let following = false;
    let pending = false;
    const open = () => {
      const route = parseRoute(window.location.hash);
      if (!route) return;
      following = true;
      const { scenarioId, explore } = useLab.getState();
      // Another scenario starts from its beginning, with nothing left over from the last one.
      if (route.scenarioId && route.scenarioId !== scenarioId) pickScenario(route.scenarioId);
      if (route.module === 'explorer' && !route.func && explore === 'function') useLab.getState().set({ func: null });
      useLab.getState().set(route);
      if (route.func) chooseFunction(route.func);
      window.scrollTo(0, document.documentElement.scrollHeight);
      queueMicrotask(() => { following = false; });
    };
    // Written after the whole change has landed, so one click makes one history entry.
    const write = () => {
      pending = false;
      const s = useLab.getState();
      // Nothing is written while the introduction is still showing.
      const hash = s.lab ? formatRoute(s) : null;
      if (hash && hash !== window.location.hash) window.history[following ? 'replaceState' : 'pushState'](null, '', hash);
    };
    // Back to an address without a place is back to the introduction.
    const back = () => {
      if (!window.location.hash) window.scrollTo(0, 0);
    };
    open();
    window.addEventListener('hashchange', open);
    window.addEventListener('popstate', back);
    const stop = useLab.subscribe((s) => {
      if (pending || !s.lab) return;
      pending = true;
      queueMicrotask(write);
    });
    return () => {
      window.removeEventListener('hashchange', open);
      window.removeEventListener('popstate', back);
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
    if (route?.func) chooseFunction(route.func);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }

  return (
    <main ref={root} data-visual={visual} style={{ '--reveal': 0 } as React.CSSProperties}>
      <Loader ready={ready} status={status} />
      <BrainStage />
      <AccountSync />

      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 max-sm:gap-1 max-sm:px-1.5 md:px-8">
        <button
          aria-label="NeuraLens. Home"
          className={`pointer-events-auto min-h-11 font-serif text-2xl italic tracking-tight ${lab ? 'max-sm:text-lg' : ''}`}
          onClick={() => {
            window.history.pushState(null, '', window.location.pathname + window.location.search);
            window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          }}
        >
          NeuraLens.
        </button>
        <SmallMenu current={lab ? current : null} go={go} wide={lab && current === 'explorer'} />
        <nav aria-label="Main" className={`pointer-events-auto hidden min-w-0 gap-0.5 text-[13px] xl:gap-1 ${lab && current === 'explorer' ? 'mr-auto min-[1360px]:flex' : 'lg:flex'}`}>
          {MODULES.map(([id, label, long]) => (
            <button
              key={id}
              onClick={() => go(id)}
              aria-current={lab && current === id ? 'page' : undefined}
              className={`min-h-11 whitespace-nowrap px-2 transition-colors hover:text-anatomy xl:px-3 ${
                lab && current === id ? 'font-medium text-anatomy' : 'text-mute'
              }`}
            >
              {/* The explorer only shows this row from 1360px, where its toolbar leaves room for full names. */}
              <span className={lab && current === 'explorer' ? 'hidden' : 'xl:hidden'}>{label}</span>
              <span className={lab && current === 'explorer' ? '' : 'hidden xl:inline'}>{long}</span>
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
          onClick={() => enter('lifestyle')}
          className={`pointer-events-auto whitespace-nowrap bg-anatomy px-4 py-2 text-[13px] font-medium text-ink transition-opacity max-sm:hidden ${
            lab ? 'hidden' : ''
          }`}
        >
          Skip intro
        </button>
      </header>

      <Story enter={enter} ready={ready} status={status} />
      <PathBar go={(hash) => enter(parseRoute(hash)!.module, hash)} />

      {visual === 'text' && (
        <p role="status" className={`glass fixed left-1/2 z-40 ${lab ? 'bottom-2' : 'top-16'} w-max max-w-[92vw] -translate-x-1/2 px-4 py-2 text-center text-[13px]`}>
          You’re viewing the words-only version. Everything the brain pictures show is written out.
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
        ) : comparingDays ? (
          <LifestyleLab />
        ) : (
        <div
          key={current}
          className={`rv-up scroll-thin absolute inset-x-0 bottom-0 flex flex-col gap-3 ${workspace ? 'top-16 max-lg:bg-ink' : 'h-[50%] [@media(max-height:520px)]:h-[75%] short-wide:!left-1/2 short-wide:!top-16 short-wide:!h-auto'} overflow-y-auto overflow-x-hidden p-3 lg:contents ${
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
