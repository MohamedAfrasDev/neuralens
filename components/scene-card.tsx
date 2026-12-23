/**
 * A small drawing of what is in front of the person at this moment. Every part comes from the scenario
 * node, so it shows their decisions and nothing else. The interfaces and stories are invented.
 */
import type { Scene } from '@/lib/scenarios';

const enter = 'motion-safe:animate-[appear_0.35s_ease-out_both]';

export function SceneCard({ scene, compact = false }: { scene: Scene; compact?: boolean }) {
  const label = `${scene.heading}. ${scene.lines.join('. ')}${scene.alert ? `. Notification: ${scene.alert}` : ''}`;
  const Frame = scene.kind === 'phone' ? Phone : scene.kind === 'document' ? Paper : Planner;
  return (
    <div role="img" aria-label={label} className={`${enter} relative`}>
      <Frame heading={scene.heading} lines={compact ? scene.lines.slice(0, 2) : scene.lines} />
      {scene.alert && (
        <div className="motion-safe:animate-[drop_0.45s_ease-out_both] absolute inset-x-3 -top-1.5 flex items-start gap-2 rounded-xl bg-anatomy px-3 py-2 text-ink shadow-lg">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-[#c98a2c] text-[11px] font-semibold text-anatomy">!</span>
          <span className="text-[12px] leading-snug">{scene.alert}</span>
        </div>
      )}
    </div>
  );
}

interface Content {
  heading: string;
  lines: string[];
}

/** An invented phone: status bar, a plain app title and its cards. */
function Phone({ heading, lines }: Content) {
  return (
    <div className="mx-auto w-56 rounded-[1.6rem] border-[5px] border-anatomy bg-panel px-2 pb-3 pt-1.5 shadow-md">
      <div aria-hidden className="mx-auto mb-1.5 h-1.5 w-14 rounded-full bg-anatomy" />
      <p className="border-b border-anatomy/10 pb-1 text-center text-[12px] font-semibold text-anatomy">{heading}</p>
      <div className="mt-1.5 space-y-1.5">
        {lines.map((line, i) => (
          <p key={line} style={{ animationDelay: `${0.1 + i * 0.09}s` }} className={`${enter} rounded-lg border border-anatomy/10 bg-ink px-2.5 py-2 text-[12px] leading-snug text-anatomy`}>
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

/** The thing being worked on: a page with a title bar and text. */
function Paper({ heading, lines }: Content) {
  return (
    <div className="overflow-hidden rounded-lg border border-anatomy/20 bg-panel shadow-[0_2px_0_#fff,0_4px_10px_rgb(28_35_48/0.12)]">
      <p className="flex items-center gap-1 border-b border-anatomy/10 bg-ink px-2.5 py-1.5 text-[11px] font-medium text-anatomy">
        <span aria-hidden className="size-1.5 rounded-full bg-anatomy/30" />
        <span aria-hidden className="size-1.5 rounded-full bg-anatomy/30" />
        <span className="ml-1.5 truncate">{heading}</span>
      </p>
      <div className="border-l-2 border-[#b35c2e]/40 py-2 pl-3 pr-2.5">
        {lines.map((line, i) => (
          <p key={line} className={`font-serif leading-snug text-anatomy ${i ? 'mt-1 text-[12.5px]' : 'text-[14px]'}`}>
            {line}
          </p>
        ))}
        <div aria-hidden className="mt-2 space-y-1">
          <span className="block h-1 w-full rounded bg-anatomy/10" />
          <span className="block h-1 w-3/4 rounded bg-anatomy/10" />
        </div>
      </div>
    </div>
  );
}

/** Times and plans. */
function Planner({ heading, lines }: Content) {
  return (
    <div className="rounded-lg border border-anatomy/20 bg-panel p-2.5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-anatomy">{heading}</p>
      <ul className="mt-1.5 space-y-1">
        {lines.map((line) => (
          <li key={line} className="rounded border-l-[3px] border-accent bg-ink px-2 py-1 text-[12px] tabular-nums text-anatomy">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}
