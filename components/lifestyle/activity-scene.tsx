/** A small line drawing of where an activity happens, so a day reads at a glance. Decorative. */
import type { Kind } from '@/lib/lifestyle/day';

const DRAWINGS: Record<Kind, React.ReactNode> = {
  sleep: <path d="M30 70V30M30 56H170V70M170 56V46Q170 40 160 40H70V56M40 48q0-10 12-10t12 10M150 12a14 14 0 1 0 14 18a11 11 0 0 1-14-18" />,
  meal: <path d="M20 58H180M40 58V74M160 58V74M70 58q30-20 60 0M84 44q-4-8 2-14M100 42q-4-10 2-18M116 44q-4-8 2-14M50 58V34m-6 0v12q6 8 12 0V34M150 58V30q10 6 0 22" />,
  walk: <path d="M10 72H190M96 20a8 8 0 1 0 0.1 0M96 36l-4 18l-12 18M92 54l14 8l4 10M96 40l16 10M96 40l-14 10M150 72V44m0 0q-18-4-12-18q4-14 18-10q18 4 10 18q-4 10-16 10" />,
  sport: <path d="M10 72H190M80 18a8 8 0 1 0 0.1 0M80 32l12 20l-10 8l4 14M92 52l18 6l-2 16M82 36l-18 8l-8-6M84 38l20 4l8-10M145 38a11 11 0 1 0 0.1 0M136 45q10 2 18-4" />,
  study: <path d="M20 56H180M34 56V74M166 56V74M60 56V44q20-8 40 0q20-8 40 0v12M100 44v12M160 56V26l-16-10M144 16l-10 10h20z" />,
  work: <path d="M20 58H180M36 58V74M164 58V74M70 52H130V22H70zM100 52v6M60 58l10-6h60l10 6M150 58V42h14v16" />,
  reading: <path d="M50 74V40q0-12 14-12t14 12v18h30M100 14a9 9 0 1 0 0.1 0M94 34l-4 24M78 46l24-4M104 38l28-6v24l-28 6zM132 32l22 8v20l-22-4" />,
  scrolling: <path d="M82 10h36q6 0 6 6v50q0 6-6 6H82q-6 0-6-6V16q0-6 6-6zM92 18h16M84 28h32v12H84zM84 48h32M84 56h24M140 30l8-6M142 42h12M140 54l8 6" />,
  social: <path d="M10 74H190M60 30a9 9 0 1 0 0.1 0M140 30a9 9 0 1 0 0.1 0M60 48v26M140 48v26M60 54l18 6M140 54l-18 6M76 14h24v14H88l-6 6v-6h-6zM110 20h22v14h-6v6l-6-6h-10z" />,
  rest: <path d="M60 74V50q0-10 10-10h8v18h44V40h8q10 0 10 10v24M60 62H140M100 20a9 9 0 1 0 0.1 0M94 38l-4 20M106 38l4 20" />,
  hobby: <path d="M60 70V14h60v56M60 56h60M76 30q8-10 14 2t16 0M140 66l24-30l8 6l-24 30l-10 2zM50 70l10-10" />,
  travel: <path d="M30 20h130q10 0 10 10v34H30zM30 44h140M62 20v24M96 20v24M130 20v24M54 64a7 7 0 1 0 0.1 0M146 64a7 7 0 1 0 0.1 0M10 74H190" />,
};

export function ActivityScene({ kind }: { kind: Kind }) {
  return (
    <svg aria-hidden viewBox="0 0 200 80" className="h-16 w-full max-lg:hidden [@media(max-height:820px)]:!hidden" fill="none" stroke="#181a33" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
      {DRAWINGS[kind]}
    </svg>
  );
}
