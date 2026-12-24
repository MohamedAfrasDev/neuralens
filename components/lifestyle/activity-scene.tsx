/** A small picture of what is happening, so a day can be read at a glance. Decorative: the words say it too. */
import type { Kind } from '@/lib/lifestyle/day';

const SKIN = '#c98d68';
const INK = '#2b2d4a';
const WOOD = '#a9754f';
const TEAL = '#4f8a8b';
const CLAY = '#c4593c';
const NAVY = '#3f5f8f';
const CREAM = '#fbf3e4';
const SUN = '#f2b23e';
const LEAF = '#6c9a57';

const head = (x: number, y: number) => (
  <>
    <circle cx={x} cy={y} r="8" fill={SKIN} stroke="none" />
    <path d={`M${x - 8} ${y - 1}q1-10 10-9q7 1 6 8q-8 0-11-4q-1 4-5 5z`} fill={INK} stroke="none" />
  </>
);
/** A limb or a body: a thick rounded line. */
const limb = (d: string, colour: string, width = 7) => <path d={d} stroke={colour} strokeWidth={width} fill="none" />;
const box = (x: number, y: number, w: number, h: number, fill: string, r = 3) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} stroke="none" />;
const floor = <path d="M8 74H192" stroke={INK} strokeOpacity="0.35" strokeWidth="1.2" />;
const table = (
  <>
    {box(92, 48, 92, 5, WOOD, 2)}
    {limb('M98 53v20M178 53v20', WOOD, 3)}
  </>
);
const seated = (
  <>
    {limb('M52 34v24h22v15', NAVY)}
    {limb('M52 34v20', TEAL, 12)}
    {box(36, 30, 5, 44, WOOD, 2)}
    {box(36, 58, 28, 4, WOOD, 2)}
    {head(54, 21)}
  </>
);

const DRAWINGS: Record<Kind | 'waking', React.ReactNode> = {
  sleep: (
    <>
      {box(20, 26, 8, 48, WOOD)}
      {box(24, 52, 152, 14, CREAM)}
      {box(32, 42, 30, 12, '#dfe6f2', 6)}
      {head(48, 40)}
      <path d="M62 52q6-16 40-12t70 8v10H62z" fill={NAVY} stroke="none" />
      <path d="M150 10a11 11 0 1 0 14 14a9 9 0 0 1-14-14z" fill={SUN} stroke="none" />
      <text x="70" y="26" fontSize="11" fill={INK}>z</text>
      <text x="80" y="18" fontSize="14" fill={INK}>z</text>
    </>
  ),
  waking: (
    <>
      {box(132, 8, 52, 40, '#cfe3ee')}
      <circle cx="158" cy="34" r="11" fill={SUN} stroke="none" />
      <path d="M158 14v5M140 34h5M145 21l4 4M171 21l-4 4M171 34h5" stroke={SUN} strokeWidth="2" />
      {box(20, 30, 8, 44, WOOD)}
      {box(24, 56, 100, 12, CREAM)}
      {limb('M64 34v22h40', NAVY, 9)}
      {limb('M64 34v18', CLAY, 12)}
      {limb('M64 36l-18-22', SKIN, 5)}
      {limb('M64 36l20-20', SKIN, 5)}
      {head(64, 22)}
    </>
  ),
  meal: (
    <>
      {seated}
      {table}
      {limb('M54 38l18 12l26-6', SKIN, 5)}
      <ellipse cx="124" cy="46" rx="22" ry="4" fill={CREAM} stroke={INK} strokeWidth="1" />
      <path d="M110 45q14-18 28 0z" fill={CREAM} stroke={INK} strokeWidth="1" />
      <circle cx="118" cy="40" r="4" fill={CLAY} stroke="none" />
      <circle cx="130" cy="41" r="4" fill={LEAF} stroke="none" />
      {box(158, 34, 10, 14, '#cfe3ee', 2)}
    </>
  ),
  study: (
    <>
      {seated}
      {table}
      {limb('M54 38l18 12l28-4', SKIN, 5)}
      <path d="M100 47V38q12-5 22 1q10-6 22-1v9z" fill={CREAM} stroke={INK} strokeWidth="1" />
      <path d="M122 39v8" stroke={INK} strokeWidth="1" />
      {limb('M168 48V24l-14-8', INK, 2.5)}
      <path d="M146 22l10-14l8 8z" fill={SUN} stroke="none" />
    </>
  ),
  work: (
    <>
      {seated}
      {table}
      {limb('M54 38l18 12l30-4', SKIN, 5)}
      {box(116, 20, 38, 26, INK)}
      {box(119, 23, 32, 20, '#cfe3ee', 1)}
      {box(106, 45, 34, 3, '#9aa0b4', 1)}
      {box(164, 36, 10, 12, CLAY, 2)}
    </>
  ),
  reading: (
    <>
      <path d="M56 24q-14 0-14 20v24h62V54H66V36q0-12-10-12z" fill={CLAY} stroke="none" />
      {limb('M70 32v24h30l4 16', NAVY, 9)}
      {limb('M70 34v20', TEAL, 12)}
      {head(72, 20)}
      {limb('M70 40l12 10l14-10', SKIN, 5)}
      <path d="M90 42l12 3l12-6v-14l-12 6l-12-3z" fill={CREAM} stroke={INK} strokeWidth="1" />
      {limb('M162 74V20', INK, 2)}
      <path d="M150 26l6-14h12l6 14z" fill={SUN} stroke="none" />
    </>
  ),
  walk: (
    <>
      <circle cx="30" cy="20" r="10" fill={SUN} stroke="none" />
      {box(158, 44, 6, 30, WOOD, 2)}
      <circle cx="161" cy="32" r="18" fill={LEAF} stroke="none" />
      {limb('M96 46l-12 26', NAVY)}
      {limb('M96 46l10 14l6 12', NAVY)}
      {limb('M98 28l-3 18', CLAY, 12)}
      {limb('M98 32l-12 14M98 32l14 10', SKIN, 5)}
      {head(100, 16)}
    </>
  ),
  sport: (
    <>
      {limb('M88 46l-22 8l-12 14', NAVY)}
      {limb('M88 46l20 6l2 20', NAVY)}
      {limb('M96 28l-8 18', CLAY, 12)}
      {limb('M94 32l-22-2l-8 10M96 32l22 8l12-10', SKIN, 5)}
      {head(100, 16)}
      <circle cx="150" cy="36" r="11" fill={CREAM} stroke={INK} />
      <path d="M140 34q10 6 20 0M150 25q-6 11 0 22" stroke={INK} fill="none" />
      {limb('M22 34h22M14 46h22M26 58h18', TEAL, 2)}
    </>
  ),
  social: (
    <>
      {limb('M62 40v14l-6 18M62 54l8 18', NAVY)}
      {limb('M62 36v18', TEAL, 13)}
      {limb('M138 40v14l-8 18M138 54l6 18', NAVY)}
      {limb('M138 36v18', CLAY, 13)}
      {limb('M64 38l20 8M136 38l-20 8', SKIN, 5)}
      {head(62, 24)}
      {head(138, 24)}
      <path d="M76 6h26v14H86l-6 6v-6h-4z" fill={CREAM} stroke={INK} />
      <path d="M106 16h22v14h-4v6l-6-6h-12z" fill={CREAM} stroke={INK} />
    </>
  ),
  scrolling: (
    <>
      {box(30, 50, 76, 14, TEAL, 6)}
      {box(28, 28, 16, 44, TEAL, 8)}
      {limb('M58 34l4 22h30l6 16', NAVY, 9)}
      {limb('M58 34v20', CLAY, 12)}
      {head(64, 22)}
      {limb('M60 38l14 14l18-12', SKIN, 5)}
      {box(90, 26, 15, 26, INK, 3)}
      {box(92.5, 30, 10, 17, '#cfe3ee', 1)}
      <path d="M116 30h30M116 40h22M116 50h28" stroke={INK} strokeOpacity="0.4" strokeWidth="3" />
    </>
  ),
  rest: (
    <>
      {box(52, 44, 96, 26, TEAL, 8)}
      {box(44, 40, 14, 32, TEAL, 6)}
      {box(142, 40, 14, 32, TEAL, 6)}
      {limb('M96 30l2 24l30 4v14', NAVY, 9)}
      {limb('M96 32l2 20', CLAY, 12)}
      {head(94, 18)}
      {limb('M94 36l-20 8M100 36l22 8', SKIN, 5)}
      <path d="M166 72q-2-22 8-30q10 12 0 30z" fill={LEAF} stroke="none" />
    </>
  ),
  hobby: (
    <>
      {limb('M64 34v22h18l4 16', NAVY, 9)}
      {limb('M64 34v20', TEAL, 12)}
      {box(48, 56, 28, 5, WOOD, 2)}
      {limb('M52 61v12M72 61v12', WOOD, 3)}
      {head(66, 22)}
      {limb('M66 38l22 6l20-14', SKIN, 5)}
      {limb('M106 74l16-58l18 58', WOOD, 3)}
      {box(104, 16, 40, 34, CREAM, 2)}
      <circle cx="115" cy="28" r="6" fill={SUN} stroke="none" />
      <path d="M106 46q12-14 20-4t16-6v12h-36z" fill={LEAF} stroke="none" />
    </>
  ),
  travel: (
    <>
      {box(28, 18, 144, 46, CLAY, 10)}
      {[40, 72, 104].map((x) => <g key={x}>{box(x, 26, 26, 18, '#cfe3ee')}</g>)}
      {box(138, 26, 24, 34, '#cfe3ee')}
      {head(84, 36)}
      <circle cx="58" cy="65" r="9" fill={INK} stroke="none" />
      <circle cx="142" cy="65" r="9" fill={INK} stroke="none" />
    </>
  ),
};

export function ActivityScene({ kind, waking = false }: { kind: Kind; waking?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 200 80" className="h-20 w-full [@media(max-height:820px)]:lg:h-14" strokeLinecap="round" strokeLinejoin="round">
      {floor}
      {DRAWINGS[waking ? 'waking' : kind]}
    </svg>
  );
}
