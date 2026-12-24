'use client';

/**
 * Covers the window until the brain can be shown, then never returns: a later loss of the model has
 * its own message and fallback. A download that stalls can be skipped, so nobody is shut out.
 */
import { useEffect, useRef, useState } from 'react';

const PATIENCE = 15_000;

export function Loader({ ready, status }: { ready: boolean; status: string }) {
  const [done, setDone] = useState(false);
  const [slow, setSlow] = useState(false);
  const cover = useRef<HTMLDivElement>(null);
  if (ready && !done) setDone(true);

  useEffect(() => {
    const element = cover.current;
    if (!element) return;
    // The page behind must not scroll on while it cannot be seen.
    const hold = (e: Event) => e.preventDefault();
    element.addEventListener('wheel', hold, { passive: false });
    element.addEventListener('touchmove', hold, { passive: false });
    const timer = window.setTimeout(() => setSlow(true), PATIENCE);
    return () => {
      window.clearTimeout(timer);
      element.removeEventListener('wheel', hold);
      element.removeEventListener('touchmove', hold);
    };
  }, [done]);

  if (done) return null;
  return (
    <div ref={cover} data-loader className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-ink px-6 text-center">
      {/* Without scripts nothing would ever lift the cover. */}
      <noscript>
        <style>{'[data-loader]{display:none!important}'}</style>
      </noscript>
      <p className="font-serif text-3xl italic tracking-tight">NeuraLens.</p>
      <div aria-hidden className="h-px w-40 overflow-hidden bg-anatomy/20">
        <div className="h-full w-full origin-left bg-select motion-safe:animate-[fill_1.4s_ease-in-out_infinite]" />
      </div>
      <p role="status" className="text-[13px] text-mute">
        {status}…
      </p>
      {slow && (
        <button className="chip mt-2" onClick={() => setDone(true)}>
          This is taking a while. Continue without waiting
        </button>
      )}
    </div>
  );
}
