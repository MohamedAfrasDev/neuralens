'use client';

/** Floating zoom and orientation controls for the explorer. */
import { viewPose, type ViewDirection } from '@/engine/BrainEngine';
import { useLab } from '@/lib/store';

const ORIENTATIONS: [ViewDirection, string][] = [
  ['left', 'Left'],
  ['right', 'Right'],
  ['anterior', 'Front'],
  ['posterior', 'Back'],
  ['superior', 'Top'],
  ['inferior', 'Bottom'],
];

export function CameraBar() {
  const engine = useLab((s) => s.engine);
  const visual = useLab((s) => s.visual);
  const look = (direction: ViewDirection) =>
    window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...viewPose(direction), chosen: true } }));
  if (visual === 'text') return null;
  const button = 'shrink-0 px-2 py-1.5 hover:bg-anatomy/10 xl:px-2.5';
  const square = 'size-8 shrink-0 text-base leading-none hover:bg-anatomy/10';

  return (
    <div data-enter data-lift className="rv-up order-first flex shrink-0 justify-center lg:pointer-events-none lg:absolute lg:bottom-4 lg:left-64 lg:right-76 xl:left-72 xl:right-84">
      <div role="toolbar" aria-label="Camera" className="glass flex max-w-full flex-wrap items-center justify-center p-1 lg:flex-nowrap text-[11.5px] xl:text-[12.5px] lg:pointer-events-auto">
        {/* The illustrations are fixed pictures, so there is nothing to zoom. */}
        {visual === '3d' && (
          <>
        <button className={square} aria-label="Zoom out" title="Zoom out" onClick={() => engine?.dolly(1.2)}>
          −
        </button>
        <button className={square} aria-label="Zoom in" title="Zoom in" onClick={() => engine?.dolly(1 / 1.2)}>
          +
        </button>
        <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-anatomy/15" />
          </>
        )}
        {ORIENTATIONS.map(([direction, label]) => (
          <button key={direction} className={button} title={`View from the ${label.toLowerCase()}`} onClick={() => look(direction)}>
            {label}
          </button>
        ))}
        <span aria-hidden className="mx-1 h-4 w-px shrink-0 bg-anatomy/15" />
        <button className={button} onClick={() => window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...viewPose('default'), reset: true } }))}>
          Reset
        </button>
      </div>
    </div>
  );
}
