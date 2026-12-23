'use client';

/** The two sessions drawn on one time scale, from the same scenario nodes that drive the brains. */
import { duration } from '@/lib/compare';
import { segments } from '@/lib/graph';
import { TASK_LABEL, type Scenario, type Task } from '@/lib/scenarios';

const COLOUR: Record<Task, string> = {
  study: 'bg-[#dbe7de]',
  work: 'bg-[#dbe7de]',
  phone: 'bg-[#f0d3bf]',
  message: 'bg-[#f3e2b8]',
  break: 'bg-[#d3e2ea]',
  evening: 'bg-[#e4e0d6]',
  sleep: 'bg-[#d5d9e8]',
  test: 'bg-[#e6dcea]',
};

interface Props {
  scenario: Scenario;
  paths: Record<'a' | 'b', string[]>;
  position: number;
  max: number;
  onSeek: (minute: number) => void;
}

export function Tracks({ scenario, paths, position, max, onSeek }: Props) {
  const percent = (minute: number) => `${(minute / max) * 100}%`;
  const ticks = Array.from({ length: 5 }, (_, i) => Math.round((max * i) / 4));
  return (
    <div className="grid grid-cols-[1.25rem_1fr] items-center gap-x-2 gap-y-1">
      {(['a', 'b'] as const).map((side) => (
        <div key={side} className="contents">
          <span className={`grid size-5 place-items-center rounded-full text-[11px] font-semibold text-white ${side === 'a' ? 'bg-[#b8781c]' : 'bg-[#12707f]'}`}>
            {side.toUpperCase()}
          </span>
          <ol className="relative h-9" aria-label={`Events in pattern ${side.toUpperCase()}`}>
            {segments(scenario, paths[side]).map((s, i) => {
              const now = position >= s.start && (position < s.end || (position >= max && s.end === max));
              return (
                <li key={i} className="absolute inset-y-0 px-px" style={{ left: percent(s.start), width: percent(s.end - s.start) }}>
                  <button
                    onClick={() => onSeek(s.start)}
                    aria-current={now ? 'step' : undefined}
                    aria-label={`${side.toUpperCase()}: ${s.node.label}, ${TASK_LABEL[s.node.task]}, minute ${s.start} to ${s.end}`}
                    title={`${s.node.label} · ${duration(s.end - s.start)}`}
                    className={`size-full overflow-hidden text-ellipsis whitespace-nowrap rounded border-t-2 px-1 text-left text-[10.5px] text-anatomy ${COLOUR[s.node.task]} ${
                      now ? 'border-anatomy font-semibold' : 'border-transparent'
                    }`}
                  >
                    {(s.end - s.start) / max > 0.09 ? s.node.label : ''}
                  </button>
                </li>
              );
            })}
            <li aria-hidden className="pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 bg-anatomy" style={{ left: percent(position) }} />
          </ol>
        </div>
      ))}
      <span />
      <input type="range" aria-label="Timeline" aria-valuetext={`Minute ${position} of ${max}`} className="w-full" min={0} max={max} step={1} value={position} onChange={(e) => onSeek(Number(e.target.value))} />
      <span />
      <div aria-hidden className="relative h-3.5 text-[10px] tabular-nums text-mute">
        {ticks.map((t, i) => (
          <span key={t} className={`absolute whitespace-nowrap ${i === 0 ? '' : i === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: percent(t) }}>
            {t} min
          </span>
        ))}
      </div>
    </div>
  );
}
