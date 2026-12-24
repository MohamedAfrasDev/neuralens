'use client';

/** The two sessions drawn on one time scale, from the same scenario nodes that drive the brains. */
import { duration } from '@/lib/compare';
import { segments } from '@/lib/graph';
import { chapters } from '@/lib/plain';
import type { Scenario, Task } from '@/lib/scenarios';
import { Icon, type IconName } from './icons';

export type Activity = 'focus' | 'return' | 'phone' | 'message' | 'break' | 'evening' | 'sleep' | 'test' | 'done' | 'free';

/** Activity colours are pale fills with an icon; the two paths keep their own strong colours. */
export const ACTIVITY: Record<Activity, { label: string; icon: IconName; colour: string }> = {
  focus: { label: 'Studying or working', icon: 'book', colour: 'bg-[#d5e6da]' },
  return: { label: 'Returning to work', icon: 'return', colour: 'bg-[#e8efc9]' },
  phone: { label: 'On the phone', icon: 'phone', colour: 'bg-[#f2cdb8]' },
  message: { label: 'Messages', icon: 'message', colour: 'bg-[#f5e2ad]' },
  break: { label: 'Planned break', icon: 'cup', colour: 'bg-[#dcd3ee]' },
  evening: { label: 'Evening', icon: 'moon', colour: 'bg-[#e4e0d6]' },
  sleep: { label: 'Sleep', icon: 'bed', colour: 'bg-[#d5d9e8]' },
  test: { label: 'Attention task', icon: 'target', colour: 'bg-[#f0d6e4]' },
  done: { label: 'Completed', icon: 'check', colour: 'bg-panel border border-anatomy/25' },
  free: { label: 'Unallocated', icon: 'blank', colour: 'bg-[repeating-linear-gradient(45deg,#f1e6da_0_4px,#fff_4px_8px)]' },
};

export const activityOf = (task: Task, chapter: string): Activity =>
  task === 'study' || task === 'work' ? (chapter.startsWith('Back') ? 'return' : 'focus') : task;

interface Props {
  scenario: Scenario;
  paths: Record<'a' | 'b', string[]>;
  position: number;
  max: number;
  /** What the time after a path ends means. */
  after: 'done' | 'free';
  onSeek: (minute: number) => void;
}

export function Tracks({ scenario, paths, position, max, after, onSeek }: Props) {
  const percent = (minute: number) => `${(minute / max) * 100}%`;
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  const used = new Set<Activity>();

  const rows = (['a', 'b'] as const).map((side) => {
    const events = segments(scenario, paths[side]);
    // Steps in a row from one chapter share a block; previous and next still visit each step.
    const blocks: { title: string; activity: Activity; start: number; end: number; count: number }[] = chapters(scenario, paths[side]).map((c) => {
      const first = events[c.steps[0]];
      return { title: c.title, activity: activityOf(first.node.task, c.title), start: first.start, end: events[c.steps[c.steps.length - 1]].end, count: c.steps.length };
    });
    const end = events[events.length - 1].end;
    if (end < max) blocks.push({ title: ACTIVITY[after].label, activity: after, start: end, end: max, count: 1 });
    blocks.forEach((b) => used.add(b.activity));
    return { side, blocks };
  });

  return (
    <div>
      <div className="grid grid-cols-[1.75rem_1fr] items-center gap-x-2 gap-y-1">
        {rows.map(({ side, blocks }) => (
          <div key={side} className="contents">
            <span className={`grid size-7 place-items-center font-serif text-[15px] italic text-white ${side === 'a' ? 'bg-[#b3381a]' : 'bg-[#0a626e]'}`}>{side.toUpperCase()}</span>
            <ol className="relative h-11" aria-label={`Events in path ${side.toUpperCase()}`}>
              {blocks.map((b) => {
                const now = position >= b.start && (position < b.end || (position >= max && b.end === max));
                const about = `${b.title}${b.count > 1 ? `, ${b.count} steps` : ''}, ${duration(b.end - b.start)}`;
                return (
                  <li key={b.start} className="absolute inset-y-0 px-px" style={{ left: percent(b.start), width: percent(b.end - b.start) }}>
                    <button
                      onClick={() => onSeek(b.start)}
                      aria-current={now ? 'step' : undefined}
                      aria-label={`${side.toUpperCase()}: ${about}, from minute ${b.start}`}
                      title={about}
                      className={`size-full overflow-hidden text-ellipsis whitespace-nowrap rounded px-1 text-left text-[12px] text-anatomy ${ACTIVITY[b.activity].colour} ${now ? 'font-semibold outline-2 -outline-offset-2 outline-anatomy' : ''}`}
                    >
                      <Icon name={ACTIVITY[b.activity].icon} />
                      {(b.end - b.start) / max > 0.13 && ` ${b.title}`}
                    </button>
                  </li>
                );
              })}
              <li aria-hidden className="pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 bg-anatomy" style={{ left: percent(position) }} />
            </ol>
          </div>
        ))}
        <span />
        <input type="range" aria-label="Story time" aria-valuetext={`Minute ${position} of ${max}`} className="h-11 w-full" min={0} max={max} step={1} value={position} onChange={(e) => onSeek(Number(e.target.value))} />
        <span />
        <div aria-hidden className="flex justify-between text-[11.5px] tabular-nums text-mute">
          {ticks.map((t) => (
            <span key={t}>{t} min</span>
          ))}
        </div>
      </div>
      <ul aria-label="What the colours mean" className="mt-1.5 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[12px]">
        {[...used].map((id) => (
          <li key={id} className="flex items-center gap-1">
            <span aria-hidden className={`grid size-5 place-items-center rounded ${ACTIVITY[id].colour}`}>
              <Icon name={ACTIVITY[id].icon} />
            </span>
            {ACTIVITY[id].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
