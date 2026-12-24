'use client';

/**
 * Guided journeys: a chooser of everyday questions and a small bar saying where you are. Nothing is locked
 * behind a journey, and progress means only which steps were opened. It is kept in this browser and can be cleared.
 */
import { useEffect, useState } from 'react';
import { Dialog } from 'radix-ui';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PATHS, pathById, type PathId, type Step } from '@/lib/connections';
import { deviceStorage } from '@/lib/device-storage';
import { formatRoute } from '@/lib/route';
import { useLab } from '@/lib/store';
import { Icon } from './icons';

interface PathStore {
  active: PathId | null;
  /** Steps opened, per path, by position. */
  seen: Partial<Record<PathId, number[]>>;
  at: number;
  open: (id: PathId, step: number) => void;
  leave: () => void;
  clear: () => void;
}

export const usePaths = create<PathStore>()(
  persist(
    (set) => ({
      active: null,
      seen: {},
      at: 0,
      open: (id, step) => set((s) => ({ active: id, at: step, seen: { ...s.seen, [id]: [...new Set([...(s.seen[id] ?? []), step])] } })),
      leave: () => set({ active: null }),
      clear: () => set({ active: null, seen: {}, at: 0 }),
    }),
    { name: 'neuro.paths.v2', storage: deviceStorage(), skipHydration: true },
  ),
);

export function PathChooser({ trigger, go }: { trigger: React.ReactNode; go: (hash: string) => void }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<PathId | null>(null);
  const seen = usePaths((s) => s.seen);
  const path = chosen ? pathById(chosen)! : null;
  // An experiment counts as done only when it produced a result, never because its page was opened.
  const outcomes = useLab((s) => s.outcomes);
  const done = (p: PathId, step: Step, i: number) => (step.kind === 'Experiment' ? step.hash.split('/')[2] in outcomes : !!seen[p]?.includes(i));
  const start = (step: number) => {
    usePaths.getState().open(path!.id, step);
    setOpen(false);
    go(path!.steps[step].hash);
  };
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { setOpen(next); if (!next) setChosen(null); }}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-anatomy/40" />
        <Dialog.Content className="glass scroll-thin !bg-panel fixed left-1/2 top-1/2 z-50 max-h-[88svh] w-[min(34rem,94vw)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto p-5">
          <Dialog.Title className="font-serif text-2xl font-light">{path ? path.goal : 'What would you like to understand?'}</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13.5px] leading-relaxed text-mute">
            {path ? 'A few short steps. Skip any of them, and leave whenever you like.' : 'Pick a question. These are not tests and they do not assess you.'}
          </Dialog.Description>
          {path ? (
            <>
              <button className="mt-3 min-h-12 w-full bg-anatomy px-5 text-[15px] font-medium text-ink" onClick={() => start(0)}>Start this journey</button>
              <ol className="mt-3">
                {path.steps.map((s, i) => (
                  <li key={s.hash} className="border-t border-anatomy/15">
                    <button className="flex min-h-12 w-full items-start gap-3 py-2 text-left hover:bg-anatomy/5" onClick={() => start(i)}>
                      <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-anatomy/40 text-[12px]">{done(path.id, s, i) ? <Icon name="check" className="size-3.5" /> : i + 1}</span>
                      <span className="text-[14.5px]">
                        <span className="eyebrow block">{s.stage}{done(path.id, s, i) ? (s.kind === 'Experiment' ? ' · tried' : ' · opened before') : ''}</span>
                        {s.label}
                        <span className="block text-[12.5px] leading-snug text-mute">{s.why}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <button className="chip mt-3" onClick={() => setChosen(null)}>‹ All questions</button>
            </>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {PATHS.map((p) => (
                <li key={p.id}>
                  <button className="chip flex w-full items-center justify-between gap-3 !text-left" onClick={() => setChosen(p.id)}>
                    <span>{p.goal}</span>
                    {!!seen[p.id]?.length && <span className="shrink-0 text-[12px] text-mute">{seen[p.id]!.length} of {p.steps.length} opened</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Dialog.Close className="chip">Close</Dialog.Close>
            {!path && Object.keys(seen).length > 0 && <button className="min-h-11 text-[13px] text-accent underline" onClick={() => usePaths.getState().clear()}>Forget my progress</button>}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** The bar that travels with a journey: where you are, why, and the ways on, back and out. */
export function PathBar({ go }: { go: (hash: string) => void }) {
  useEffect(() => void usePaths.persist.rehydrate(), []);
  const { active, at, open, leave } = usePaths();
  const path = active ? pathById(active) : undefined;
  const here = useLab((s) => (s.lab ? formatRoute(s) : null));
  // Back, forward and the menu move between places too, so the step follows where the person actually is.
  useEffect(() => {
    const index = path?.steps.findIndex((s) => s.hash === here) ?? -1;
    if (path && index >= 0 && index !== usePaths.getState().at) usePaths.getState().open(path.id, index);
  }, [here, path]);
  // Controls anchored to the bottom of the screen move up while the bar is there (globals.css).
  const shown = Boolean(path && here);
  useEffect(() => {
    document.documentElement.toggleAttribute('data-journey', shown);
    return () => document.documentElement.removeAttribute('data-journey');
  }, [shown]);
  if (!path || !here) return null;
  const step = path.steps[at];
  const next = path.steps[at + 1];
  const move = (to: number) => {
    open(path.id, to);
    go(path.steps[to].hash);
  };
  const quiet = 'min-h-10 shrink-0 whitespace-nowrap px-2 underline underline-offset-2';
  return (
    <>
      {/* Room to scroll the last lines clear of the bar. */}
      <div aria-hidden className="h-36 lg:hidden" />
      <aside aria-label="Your guided journey" className="glass pointer-events-auto fixed bottom-2 left-1/2 z-40 w-[min(30rem,calc(100vw-1rem))] -translate-x-1/2 !bg-panel px-3 py-2 text-[13px] lg:w-[min(30rem,38vw)]">
        <div className="flex items-center gap-2">
          <PathChooser go={go} trigger={<button className="min-h-10 min-w-0 flex-1 truncate text-left"><span className="eyebrow block">{step.stage} · step {at + 1} of {path.steps.length}</span><span className="block truncate font-medium">{path.goal}</span></button>} />
          {here !== step.hash && <button className={quiet} onClick={() => move(at)}>Return to step</button>}
          <button className={quiet} onClick={leave}>Leave</button>
        </div>
        <div aria-hidden className="mt-1 flex gap-1">
          {path.steps.map((s, i) => <span key={s.hash} className={`h-1 flex-1 ${i <= at ? 'bg-accent' : 'bg-anatomy/15'}`} />)}
        </div>
        <p className="mt-1.5 leading-snug" aria-live="polite">{step.why}</p>
        <div className="mt-1.5 flex gap-2">
          <button className="chip !min-h-10" disabled={at === 0} onClick={() => move(at - 1)}>‹ Previous</button>
          {next ? (
            <button aria-label={`Next: ${next.label}`} className="min-h-10 min-w-0 flex-1 truncate bg-anatomy px-3 text-ink" onClick={() => move(at + 1)}>Next: {next.label}</button>
          ) : (
            <button className="min-h-10 flex-1 bg-anatomy px-3 text-ink" onClick={leave}>Finish journey</button>
          )}
        </div>
      </aside>
    </>
  );
}
