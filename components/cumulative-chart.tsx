'use client';

/** Both routines added up day by day. Plain multiplication of what was entered. */
import { MAX_DAYS, DAY_MARKS, type Comparison, type Values } from '@/lib/compare';

const W = 640;
const H = 200;
const PAD = { left: 44, right: 12, top: 10, bottom: 24 };

export function CumulativeChart({ series, values, labels, day, onDay }: {
  series: NonNullable<Comparison['series']>;
  values: Record<'a' | 'b', Values>;
  labels: Record<'a' | 'b', string>;
  day: number;
  onDay: (day: number) => void;
}) {
  const sides = [['a', '#8c3f1f'], ['b', '#12707f']] as const;
  const top = Math.max(1, ...sides.map(([s]) => series.value(values[s], MAX_DAYS)));
  const x = (d: number) => PAD.left + (d / MAX_DAYS) * (W - PAD.left - PAD.right);
  const y = (v: number) => H - PAD.bottom - (v / top) * (H - PAD.top - PAD.bottom);
  const show = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  return (
    <figure>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 text-[12px]">
        <span className="eyebrow">
          {series.label} ({series.unit})
        </span>
        <span aria-live="polite" className="tabular-nums">
          Day {day}:
          {sides.map(([s, colour]) => (
            <span key={s} className="ml-2 whitespace-nowrap">
              <span aria-hidden className="mr-1 inline-block h-0.5 w-4 align-middle" style={{ background: colour }} />
              {s.toUpperCase()} {labels[s]} {show(series.value(values[s], day))} {series.unit}
            </span>
          ))}
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-1 w-full cursor-crosshair"
        role="img"
        aria-label={`${series.label} over ${MAX_DAYS} days for both routines. Use the day control to choose a day.`}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const at = ((e.clientX - box.left) / box.width) * W;
          onDay(Math.max(0, Math.min(MAX_DAYS, Math.round(((at - PAD.left) / (W - PAD.left - PAD.right)) * MAX_DAYS))));
        }}
      >
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(top * f)} y2={y(top * f)} stroke="#17191d" strokeOpacity="0.12" />
            <text x={PAD.left - 6} y={y(top * f) + 4} textAnchor="end" fontSize="11" fill="#4c4b46">
              {show(top * f)}
            </text>
          </g>
        ))}
        <text x={x(0)} y={H - 8} textAnchor="middle" fontSize="11" fill="#4c4b46">
          Start
        </text>
        {DAY_MARKS.filter((d) => d > 1).map((d) => (
          <text key={d} x={x(d)} y={H - 8} textAnchor={d === MAX_DAYS ? 'end' : 'middle'} fontSize="11" fill="#4c4b46">
            Day {d}
          </text>
        ))}
        <line x1={x(day)} x2={x(day)} y1={PAD.top} y2={H - PAD.bottom} stroke="#17191d" strokeDasharray="4 3" />
        {sides.map(([s, colour]) => (
          <g key={s}>
            <path d={`M${x(0)} ${y(0)} L${x(MAX_DAYS)} ${y(series.value(values[s], MAX_DAYS))}`} stroke={colour} strokeWidth="2.5" fill="none" strokeDasharray={s === 'b' ? '8 4' : undefined} />
            <circle cx={x(day)} cy={y(series.value(values[s], day))} r="4" fill={colour}>
              <title>{`${labels[s]}, day ${day}: ${show(series.value(values[s], day))} ${series.unit}`}</title>
            </circle>
          </g>
        ))}
      </svg>
    </figure>
  );
}
