'use client';

/** The full-screen place a task is taken in: nothing else on screen, and the brain not drawing. */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLab } from '@/lib/store';

export function Workspace({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const main = document.querySelector('main');
    const page = document.documentElement;
    const { set } = useLab.getState();
    // The page behind must neither scroll (which would leave the laboratory) nor take focus.
    page.style.overflow = 'hidden';
    if (main) main.inert = true;
    set({ testing: true });
    root.current?.focus();
    return () => {
      page.style.overflow = '';
      if (main) main.inert = false;
      set({ testing: false });
    };
  }, []);

  return createPortal(
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} experiment`}
      tabIndex={-1}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-ink outline-none motion-safe:animate-[appear_0.3s_ease-out]"
    >
      <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4 py-4">
        <header className="flex items-center justify-between gap-3 border-b border-anatomy/10 pb-3">
          <h2 className="font-serif text-xl font-light">{title}</h2>
          <button className="chip" onClick={onBack}>
            Back to introduction
          </button>
        </header>
        <div className="flex flex-1 flex-col justify-center py-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
