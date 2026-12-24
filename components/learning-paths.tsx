'use client';

/**
 * Optional guided paths: a chooser and a small reminder of where you are. Nothing is locked behind a
 * path, and "seen" only means a step was opened. It is kept in this browser and can be cleared.
 */
import { useEffect, useState } from 'react';
import { Dialog } from 'radix-ui';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PATHS, pathById, type PathId } from '@/lib/connections';
import { deviceStorage } from '@/lib/device-storage';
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
    { name: 'neuro.paths.v1', storage: deviceStorage(), skipHydration: true },
  ),
);

export function PathChooser({ trigger, go }: { trigger: React.ReactNode; go: (hash: string) => void }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<PathId | null>(null);
  const seen = usePaths((s) => s.seen);
  const path = chosen ? pathById(chosen)! : null;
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
          <Dialog.Title className="font-serif text-2xl font-light">{path ? path.goal : 'Where would you like to start?'}</Dialog.Title>
          <Dialog.Description className="mt-1 text-[13.5px] leading-relaxed text-mute">
            {path ? 'Take the steps in any order, and leave whenever you like.' : 'These are things to be curious about. They are not tests and they do not assess you.'}
          </Dialog.Description>
          {path ? (
            <>
              <ol className="mt-3">
                {path.steps.map((s, i) => (
                  <li key={s.hash + i} className="border-t border-anatomy/15">
                    <button className="flex min-h-12 w-full items-center gap-3 py-1.5 text-left hover:bg-anatomy/5" onClick={() => start(i)}>
                      <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full border border-anatomy/40 text-[12px]">{seen[path.id]?.includes(i) ? <Icon name="check" className="size-3.5" /> : i + 1}</span>
                      <span className="text-[14.5px]">{s.label}<span className="block text-[12px] text-mute">{s.kind}{seen[path.id]?.includes(i) ? ' · opened before' : ''}</span></span>
                    </button>
                  </li>
                ))}
              </ol>
              <button className="chip mt-3" onClick={() => setChosen(null)}>‹ All starting points</button>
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

/** The reminder that travels with an open path: where you are, the next step, and a way out. */
export function PathBar({ go }: { go: (hash: string) => void }) {
  useEffect(() => void usePaths.persist.rehydrate(), []);
  const { active, at, open, leave } = usePaths();
  const path = active ? pathById(active) : undefined;
  if (!path) return null;
  const next = path.steps[at + 1];
  return (
    <>
    {/* Room to scroll the last lines clear of the reminder on a narrow screen. */}
    <div aria-hidden className="h-20 lg:hidden" />
    <aside aria-label="Your learning path" className="glass pointer-events-auto fixed bottom-2 left-1/2 z-40 lg:bottom-auto lg:top-[4.25rem] lg:max-xl:left-[45%] flex w-max max-w-[calc(100vw-1rem)] -translate-x-1/2 items-center gap-1.5 !bg-panel px-2 py-1.5 text-[12.5px]">
      <PathChooser go={go} trigger={<button className="min-h-9 shrink-0 whitespace-nowrap px-1 underline underline-offset-2">Path · step {at + 1} of {path.steps.length}</button>} />
      {next ? (
        <button aria-label={`Next: ${next.label}`} className="min-h-9 min-w-0 truncate bg-anatomy px-3 text-ink" onClick={() => { open(path.id, at + 1); go(next.hash); }}>
          <span className="lg:max-xl:hidden">Next: {next.label}</span>
          <span className="hidden lg:max-xl:inline">Next ›</span>
        </button>
      ) : (
        <span className="px-2">That was the last step.</span>
      )}
      <button className="min-h-9 shrink-0 px-2 underline" onClick={leave}>Leave</button>
    </aside>
    </>
  );
}
