'use client';

/** Pieces shared by every Lifestyle Lab screen, including the one hook that talks to the brain. */
import { useEffect, useState } from 'react';
import { viewPose } from '@/engine/BrainEngine';
import { claimById } from '@/lib/claims';
import { parseRoute } from '@/lib/route';
import { system, type SystemId } from '@/lib/lifestyle/systems';
import { strategyById } from '@/lib/lifestyle/strategies';
import { PLAIN_LOOK, brainFor } from '@/lib/lifestyle/visual';
import { useLife } from '@/lib/lifestyle/store';
import type { LifePage, VisualizationDefinition } from '@/lib/lifestyle/types';
import { MAX_ITEMS, addItem } from '@/lib/lifestyle/plan';
import { useLab } from '@/lib/store';
import { ClaimNote } from '../scenario-parts';
import { Icon } from '../icons';

export const summary = 'flex min-h-11 cursor-pointer select-none items-center text-[14px] font-medium text-accent';
export const more = 'border-t border-anatomy/10 pt-1';
export const primary = 'min-h-12 w-full bg-anatomy px-5 text-[15px] font-medium text-ink hover:bg-accent disabled:opacity-40';
export const field = 'min-h-11 rounded-md border border-anatomy/30 bg-panel px-2 text-[14px]';
export const right = 'rv-right glass scroll-thin shrink-0 p-4 lg:pointer-events-auto lg:absolute lg:bottom-4 lg:right-4 lg:top-16 lg:overflow-y-auto lg:p-5';

export const goTo = (lifePage: LifePage, lifeTopic: string | null = null) => useLab.getState().set({ module: 'lifestyle', lifePage, lifeTopic });
export const openHash = (hash: string) => {
  const route = parseRoute(hash);
  if (route) useLab.getState().set({ inspectId: null, ...route });
};

/** Shows a lesson on the brain for as long as the caller is on screen. */
export function useBrain(visual: VisualizationDefinition | null, focus: string | null = null) {
  const science = useLab((s) => s.science);
  const key = visual ? JSON.stringify([visual, focus, science]) : '';
  useEffect(() => {
    if (!key) return useLab.getState().set({ labBrain: null });
    const [shown, chosen, scientific] = JSON.parse(key) as [VisualizationDefinition, string | null, boolean];
    useLab.getState().set({ labBrain: brainFor(shown, scientific, chosen) });
  }, [key]);
  useEffect(() => () => useLab.getState().set({ labBrain: null, lifeLook: PLAIN_LOOK }), []);
}

const TURNS = [['left side', 'left'], ['front', 'anterior'], ['right side', 'right'], ['back', 'posterior'], ['top', 'superior']] as const;
/** Turning without dragging, for keyboards, switches and anyone who finds dragging hard. */
export function TurnButton({ className }: { className: string }) {
  const [at, setAt] = useState(0);
  const textOnly = useLab((s) => s.visual === 'text');
  if (textOnly) return null;
  const [name, next] = TURNS[(at + 1) % TURNS.length];
  return (
    <button
      className={className}
      aria-label={`Turn the brain. Next: ${name}`}
      onClick={() => {
        setAt(at + 1);
        window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...viewPose(next), chosen: true } }));
      }}
    >
      Turn
    </button>
  );
}

/** How to look at the brain. It changes the picture only, never the lesson. */
export function ViewerBar({ className = '' }: { className?: string }) {
  const { lifeLook: look, set, labBrain, visual, science } = useLab();
  const change = (p: Partial<typeof look>) => set({ lifeLook: { ...look, ...p } });
  const solid = (look.opacity ?? labBrain?.opacity ?? 1) === 1;
  if (visual === 'text') return null;
  const button = 'min-h-11 px-3 text-[13px] max-sm:px-1.5 max-sm:text-[12px] hover:bg-anatomy/10 aria-pressed:bg-anatomy aria-pressed:text-ink';
  return (
    <div data-dock="bottom" className={`rv-up order-first shrink-0 lg:pointer-events-none lg:absolute lg:bottom-4 ${className}`}>
      <div role="toolbar" aria-label="How to look at the brain" className="glass mx-auto flex w-fit max-w-full flex-wrap justify-center lg:pointer-events-auto">
        {/* One of three ways of looking. The lesson picks one; the reader can change it. */}
        <div role="group" aria-label="View" className="flex">
          <button className={button} aria-pressed={solid && !look.cut} onClick={() => change({ opacity: 1, cut: false })}>
            Surface
          </button>
          <button className={button} aria-pressed={!solid && !look.cut} onClick={() => change({ opacity: 0.15, cut: false })}>
            Inside
          </button>
          <button className={button} aria-pressed={look.cut} onClick={() => change({ cut: true })}>
            Cut
          </button>
        </div>
        <span aria-hidden className="mx-1 w-px self-stretch bg-anatomy/15" />
        <button className={button} aria-pressed={look.atlas} onClick={() => change({ atlas: !look.atlas })}>
          {science ? 'Atlas colours' : 'Colour map'}
        </button>
        <button className={button} aria-pressed={look.labels} onClick={() => change({ labels: !look.labels })}>
          Names
        </button>
        <TurnButton className={button} />
        <button
          className={button}
          onClick={() => {
            set({ lifeLook: PLAIN_LOOK });
            const view = labBrain?.view ?? 'default';
            window.dispatchEvent(new CustomEvent('brain:look', { detail: typeof view === 'string' ? viewPose(view) : view }));
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );
}

/** The areas a lesson marks. Choosing one brings it forward on the brain. */
export function Systems({ visual, focus, onFocus }: { visual: VisualizationDefinition; focus: SystemId | null; onFocus: (id: SystemId | null) => void }) {
  const science = useLab((s) => s.science);
  const rows = [...visual.primary.map((id) => [id, true] as const), ...(visual.supporting ?? []).map((id) => [id, false] as const)];
  return (
    <section aria-label="Marked on the brain">
      <h2 className="eyebrow">Marked on the brain</h2>
      <ul className="mt-1">
        {rows.map(([id, main]) => {
          const s = system(id);
          return (
            <li key={id} className="border-t border-anatomy/15">
              <button className="flex min-h-11 w-full items-start gap-2.5 py-2 text-left" aria-pressed={focus === id} onClick={() => onFocus(focus === id ? null : id)}>
                <span aria-hidden className={`mt-1.5 size-2.5 shrink-0 border border-select ${focus === id || (main && !focus) ? 'bg-select' : 'bg-select/20'}`} />
                <span>
                  <span className="text-[14px] font-semibold">{s.tag}</span>
                  {!main && <span className="ml-1.5 text-[12px] text-mute">also helping</span>}
                  <span className="block text-[13px] leading-snug">{s.role}</span>
                  {science && (
                    <span className="block text-[12px] text-mute">
                      {s.name}. {s.note}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-1 text-[12px] leading-relaxed text-mute">Colour shows what this lesson is about. It is not brain activity.</p>
    </section>
  );
}

export function Limits({ items }: { items: string[] }) {
  return (
    <section aria-label="Good to know" className="border-t border-select/50 pt-2">
      <h2 className="eyebrow !text-select">Good to know</h2>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-[13px] leading-relaxed">
        {items.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </section>
  );
}

/** Things to try, each with a way into the person's own plan. */
export function Strategies({ ids }: { ids: string[] }) {
  const { plan, picked, set } = useLife();
  const science = useLab((s) => s.science);
  return (
    <section aria-label="Things you could try">
      <h2 className="eyebrow">Things you could try</h2>
      <ul className="mt-1">
        {ids.map((id) => {
          const s = strategyById(id);
          const added = plan ? plan.items.some((i) => i.id === id) : picked.includes(id);
          const full = plan ? plan.items.length >= MAX_ITEMS : picked.length >= MAX_ITEMS;
          return (
            <li key={id} className="border-t border-anatomy/15 py-2.5 text-[13.5px] leading-relaxed">
              <p className="font-medium">{s.title}</p>
              <p>{s.instruction}</p>
              <p className="text-[12.5px] text-mute">Why: {s.why}</p>
              {science && <ClaimNote id={s.claim} hideText />}
              <button
                className="chip mt-1.5"
                aria-pressed={added}
                disabled={!added && full}
                onClick={() => {
                  if (plan) {
                    if (added) goTo('plan');
                    else set({ plan: addItem(plan, id) });
                  } else set({ picked: added ? picked.filter((p) => p !== id) : [...picked, id] });
                }}
              >
                {added ? <Icon name="check" /> : '+'} {plan ? (added ? 'In your plan' : 'Add to my plan') : added ? 'Chosen for a plan' : 'Choose for a plan'}
              </button>
              {added && !plan && (
                <button className="ml-2 min-h-11 text-accent underline underline-offset-2" onClick={() => goTo('plan')}>
                  Make my plan now ›
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {!plan && picked.length > 0 && (
        <button className="chip w-full" onClick={() => goTo('plan')}>
          Make a plan with {picked.length} {picked.length === 1 ? 'activity' : 'activities'} ›
        </button>
      )}
    </section>
  );
}

export function Research({ ids }: { ids: string[] }) {
  return (
    <div className="space-y-2.5 pb-2">
      {[...new Set(ids)].map((id) => (
        <ClaimNote key={claimById(id).id} id={id} />
      ))}
      <p className="text-[12px] text-mute">Each source was checked by the makers of NeuraLens. No scientist or doctor has reviewed these lessons.</p>
    </div>
  );
}

export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3 border-t border-anatomy/10 py-1 text-[14px]">
      <span>{label}</span>
      {children}
    </label>
  );
}
