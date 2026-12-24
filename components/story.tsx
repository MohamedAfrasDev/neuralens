'use client';

/**
 * The landing page in the normal flow of the document, over the fixed brain. Each section holds
 * still for part of its height while the brain settles beside it, then scrolls away.
 */
import { LANDING_FUNCTIONS, functionById } from '@/lib/functions';
import { HABIT_GROUPS } from '@/lib/story';
import { parseRoute } from '@/lib/route';
import { useLab, type Module } from '@/lib/store';
import { Icon } from './icons';
import { PathChooser } from './learning-paths';

const title = 'font-serif text-[clamp(2rem,4vw,3.5rem)] font-light leading-[1.02] tracking-[-0.015em]';
const lead = 'mt-4 text-[15px] leading-relaxed text-mute';
const primary = 'pointer-events-auto min-h-12 bg-anatomy px-6 text-[15px] font-medium text-ink transition-opacity hover:opacity-85';
const secondary =
  'pointer-events-auto min-h-12 px-3 text-[15px] underline decoration-anatomy/30 underline-offset-[6px] hover:decoration-anatomy';
/** Text sits on paper on small screens, where it shares the column with the brain. */
const paper = 'max-lg:border-t max-lg:border-anatomy/15 max-lg:bg-ink/95 max-lg:px-5 max-lg:py-5';

function Section({ id, label, tall = 'h-[170svh]', className, children }: { id: string; label: string; tall?: string; className: string; children: React.ReactNode }) {
  return (
    <section id={id} data-chapter aria-labelledby={label} tabIndex={-1} className={`relative ${tall} outline-none`}>
      <div className={`pointer-events-none sticky top-0 flex min-h-svh ${className}`}>{children}</div>
    </section>
  );
}

export function goTo(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The resting place of a chapter is the middle of its section.
  const top = section.offsetTop + Math.max(0, (section.offsetHeight - window.innerHeight) / 2);
  window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  section.focus({ preventScroll: true });
}

export function Story({ enter, ready, status }: { enter: (next: Module, hash?: string) => void; ready: boolean; status: string }) {
  const lab = useLab((s) => s.lab);
  return (
    <div id="story" inert={lab} className="pointer-events-none relative z-10">
      <Section id="discover" label="discover-title" tall="h-svh" className="flex-col items-center justify-end px-6 pb-6 text-center">
        <h1 id="discover-title" className="max-w-4xl text-balance font-serif text-[clamp(2.4rem,min(6vw,9.5svh),5.5rem)] font-light leading-[0.98] tracking-[-0.02em] max-[380px]:text-[2rem]">
          Understand the brain behind <em className="text-select">your behavior.</em>
        </h1>
        <p className="mt-4 max-w-lg max-[380px]:mt-2 text-balance text-[15px] leading-relaxed text-mute">
          Discover how your brain helps you think, learn, remember and make decisions.
        </p>
        <div className="mt-5 max-[380px]:mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <PathChooser go={(hash) => enter(parseRoute(hash)!.module, hash)} trigger={<button className={primary}>Start a guided journey</button>} />
          <button className={secondary} onClick={() => enter('explorer')}>
            Explore the brain
          </button>
        </div>
        <p className="eyebrow mt-3 min-h-6">
          {ready ? <button className="pointer-events-auto min-h-11 uppercase" onClick={() => goTo('habit')}>Or scroll to look around ↓</button> : `${status}…`}
        </p>
      </Section>

      <Section id="habit" label="habit-title" className="items-center max-lg:items-end lg:px-[6vw]">
        <div className={`w-full lg:max-w-md ${paper}`}>
          <h2 id="habit-title" className={title}>
            Why is it so hard to put your phone down?
          </h2>
          <p className={lead}>Attention, learning and rewards help shape your choices.</p>
          {/* A still picture of an alert: there is nothing to scroll or tap. */}
          <p className="mt-5 flex max-w-xs items-center gap-3 border border-anatomy/20 bg-panel px-3 py-2.5 text-[13px] motion-safe:animate-[drop_0.5s_ease-out]">
            <Icon name="phone" className="size-6 text-accent" />
            <span>
              <strong className="block font-medium">New message</strong>
              <span className="text-mute">“Did you see this?”</span>
            </span>
          </p>
          <ul className="mt-4 space-y-2 text-[13.5px] max-lg:space-y-1">
            {HABIT_GROUPS.map((g) => (
              <li key={g.tag} className="border-l-2 border-select pl-3">
                <strong className="font-medium">{g.tag}.</strong> <span className="text-mute">{g.role}</span>
              </li>
            ))}
          </ul>
          <button className={`${primary} mt-5`} onClick={() => enter('scenarios', '#/scenarios/doomscrolling/understand')}>
            Explore this habit
          </button>
          <p className="mt-3 text-[11.5px] leading-relaxed text-mute">
            Colour marks parts often discussed for this, not measured activity. No single part makes a habit.
          </p>
        </div>
      </Section>

      <Parts enter={enter} />

      <Section id="inside" label="inside-title" className="items-center justify-end max-lg:items-end lg:px-[6vw]">
        <div className={`w-full lg:max-w-sm ${paper}`}>
          <h2 id="inside-title" className={title}>
            There’s more beneath the surface.
          </h2>
          <p className={lead}>Explore the structures hidden inside the brain.</p>
          <dl className="mt-5 space-y-3 text-[14px]">
            <div className="border-l-2 border-accent pl-3">
              <dt className="font-medium">Corpus callosum</dt>
              <dd className="text-mute">A bridge of fibres joining the two halves.</dd>
            </div>
            <div className="border-l-2 border-accent pl-3">
              <dt className="font-medium">Brain stem</dt>
              <dd className="text-mute">The stalk to the spinal cord. It helps control breathing and waking.</dd>
            </div>
          </dl>
          <SectionNote />
        </div>
      </Section>

      <Section id="choose" label="choose-title" tall="h-[140svh]" className="flex-col justify-end px-5 pb-6 lg:px-[8vw] lg:pb-12">
        <div className="max-lg:-mx-5 max-lg:bg-ink/95 max-lg:px-5 max-lg:py-4">
          <h2 id="choose-title" className={`${title} text-center`}>
            What would you like to discover?
          </h2>
          <ul className="mt-6 grid border-t border-anatomy/25 max-lg:mt-3 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ['explorer', '#/explorer', 'Explore the brain', 'Discover its structures and what they do.'],
                ['scenarios', '#/scenarios/doomscrolling/understand', 'Understand everyday habits', 'Follow everyday situations and compare your choices.'],
                ['lifestyle', '#/lifestyle', 'Explore lifestyle', 'See how food, sleep, movement and more involve the brain.'],
                ['experiments', '#/experiments/reaction', 'Try cognitive experiments', 'Short tasks about attention, memory and reaction time.'],
              ] as const
            ).map(([module, hash, name, text]) => (
              <li key={module} className="border-b border-anatomy/25 lg:border-b-0 lg:border-l lg:first:border-l-0">
                <button className="group pointer-events-auto block min-h-16 w-full py-3 text-left hover:bg-anatomy/5 lg:px-5 lg:py-4" onClick={() => enter(module, hash)}>
                  <span className="flex items-baseline justify-between gap-3 font-serif text-xl lg:text-2xl">
                    {name}
                    <Icon name="chevron" className="size-4 -rotate-90 text-select transition-transform group-hover:translate-x-1" />
                  </span>
                  <span className="mt-1 block text-[13.5px] leading-relaxed text-mute">{text}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center">
            <PathChooser go={(hash) => enter(parseRoute(hash)!.module, hash)} trigger={<button className={secondary}>Not sure? Start from a question</button>} />
          </p>
        </div>
      </Section>

      {/* Scrolling through this brings the explorer's panels in. */}
      <div id="lab" data-chapter className="h-svh" aria-hidden />
    </div>
  );
}

function Parts({ enter }: { enter: (next: Module, hash?: string) => void }) {
  const preview = useLab((s) => s.preview);
  const count = useLab((s) => s.regions.length);
  const chosen = preview ? functionById(preview) : null;

  function further() {
    if (!chosen) return;
    useLab.getState().set({ explore: 'function' });
    enter('explorer');
    useLab.getState().set({ func: chosen.id });
  }

  return (
    <Section id="parts" label="parts-title" className="max-lg:flex-col max-lg:justify-end lg:items-center lg:justify-between lg:px-[3vw]">
      <div className="w-full lg:max-w-[23vw] max-lg:border-t max-lg:border-anatomy/15 max-lg:bg-ink/95 max-lg:px-5 max-lg:pt-4">
        <h2 id="parts-title" className={title}>
          Meet the parts of your brain.
        </h2>
        <p className={`${lead} max-lg:mt-2`}>Different brain areas work together to help you experience the world.</p>
        {/* The model's own count, not a count of the brain's regions. */}
        {count > 0 && <p className="mt-3 text-[13px] text-mute max-lg:hidden">{count} explorable anatomical structures in this model.</p>}
      </div>
      <div className="w-full lg:max-w-[24vw] max-lg:bg-ink/95 max-lg:px-5 max-lg:pb-4 max-lg:pt-3">
        <div role="group" aria-label="Show the parts used for" className="pointer-events-auto grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          {LANDING_FUNCTIONS.map((id) => {
            const f = functionById(id);
            return (
              <button
                key={id}
                className="chip flex items-center gap-2.5 text-left aria-[pressed=false]:bg-panel lg:min-h-12 lg:text-[15px]"
                aria-pressed={preview === id}
                onClick={() => useLab.getState().set({ preview: preview === id ? null : id })}
              >
                <Icon name={f.icon} className="size-4" />
                {f.short}
              </button>
            );
          })}
        </div>
        <div aria-live="polite" className="mt-4 text-[13.5px] leading-relaxed max-lg:mt-2">
          {chosen ? (
            <>
              <p>{chosen.plain}</p>
              <ul className="mt-2 space-y-1.5 max-lg:hidden">
                {chosen.groups.map((g) => (
                  <li key={g.name}>
                    <strong className="font-medium">{g.name}.</strong> <span className="text-mute">{g.role}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11.5px] text-mute max-lg:hidden">These parts work with others; none does the job alone.</p>
              <button className={`${secondary} -ml-3`} onClick={further}>
                Explore further
              </button>
            </>
          ) : (
            <p className="text-mute">Choose one to see some of the parts involved.</p>
          )}
        </div>
      </div>
    </Section>
  );
}

function SectionNote() {
  const section = useLab((s) => s.section);
  const chapter = useLab((s) => s.chapter);
  return (
    <p role="status" className="mt-4 text-[11.5px] leading-relaxed text-mute">
      {section.status === 'error'
        ? 'The cut view could not load, so the brain is shown whole.'
        : chapter === 3 && section.status !== 'ready'
          ? 'Loading the cut view…'
          : 'A real cut through the model, coloured by region and shaded by its source MRI.'}
    </p>
  );
}
