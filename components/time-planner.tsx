'use client';

/** "Where could your time go instead?" Plain subtraction and addition; nothing is assumed. */
import { duration } from '@/lib/compare';
import { fit, PURPOSES, reassign, type Moved, type Purpose } from '@/lib/routine';

const COLOUR: Record<Purpose, string> = {
  Rest: 'bg-[#7c6ca8]',
  Reading: 'bg-[#2f7a6b]',
  'Social time': 'bg-[#a2486b]',
  Movement: 'bg-[#35688f]',
  Hobbies: 'bg-[#8a6d1d]',
  'Study or work': 'bg-[#3f6d4d]',
  Other: 'bg-[#6b6558]',
};

export function TimePlanner({ freed, moved, onChange }: { freed: number; moved: Moved; onChange: (moved: Moved) => void }) {
  const { given, unallocated } = fit(freed, moved);
  const plan = Object.fromEntries(given.map((g) => [g.purpose, g.minutes])) as Record<Purpose, number>;
  return (
    <section aria-labelledby="planner">
      <h3 id="planner" className="font-serif text-xl font-light">
        Where could your time go instead?
      </h3>
      <p className="text-[13.5px]">
        Routine B frees <strong>{duration(freed)}</strong> a day. You choose what happens to it. Nothing fills it by itself.
      </p>
      <div className="mt-2 flex h-9 overflow-hidden rounded-lg border border-anatomy/20" role="img" aria-label={`Freed time: ${[...given.filter((g) => g.minutes).map((g) => `${g.purpose} ${duration(g.minutes)}`), `unallocated ${duration(unallocated)}`].join(', ')}`}>
        {given.map((g) => g.minutes > 0 && <span key={g.purpose} className={COLOUR[g.purpose]} style={{ width: `${(g.minutes / freed) * 100}%` }} />)}
        <span className="flex-1 bg-[repeating-linear-gradient(45deg,#f1e6da_0_4px,#fff_4px_8px)]" />
      </div>
      <p className="mt-1 text-[13px] font-medium" aria-live="polite">
        Still unallocated: {duration(unallocated)}
      </p>
      <div className="mt-1 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {PURPOSES.map((p) => (
          <label key={p} className="block text-[13px]">
            <span className="flex justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span aria-hidden className={`size-3 rounded-sm ${COLOUR[p]}`} />
                {p}
              </span>
              <span className="tabular-nums text-mute">{duration(plan[p])}</span>
            </span>
            <input type="range" className="h-11 w-full" min={0} max={freed} step={15} value={plan[p]} aria-label={`Time for ${p.toLowerCase()}`} aria-valuetext={duration(plan[p])} onChange={(e) => onChange(reassign(freed, plan, p, Number(e.target.value)))} />
          </label>
        ))}
      </div>
      <button className="chip mt-1" onClick={() => onChange({})}>
        Leave it all unallocated
      </button>
    </section>
  );
}
