/**
 * Our own small drawings of the foods in the meal builder, so each can be recognised at a glance.
 * They are pictures of what a food is, never of how much to eat. Decorative: the name sits beside them.
 */

const LINE = '#4a3b35';
const bowl = (fill: string) => (
  <>
    <path d="M6 22h36q-2 18-18 18T6 22z" fill="#b5654a" />
    <ellipse cx="24" cy="22" rx="18" ry="6" fill={fill} />
  </>
);
const grains = (colour: string, edge: string) => (
  <g fill={colour} stroke={edge} strokeWidth="0.6">
    {[[15, 20], [21, 18], [28, 19], [33, 21], [18, 23], [25, 23], [31, 24], [24, 15], [19, 15], [29, 15]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx="3.2" ry="1.7" transform={`rotate(${(i % 3) * 35 - 35} ${x} ${y})`} />
    ))}
  </g>
);
const dots = (colour: string, r: number) => (
  <g fill={colour}>
    {[[14, 21], [21, 19], [29, 19], [35, 21], [18, 24], [26, 23], [31, 25], [24, 17]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} />)}
  </g>
);
const fish = (body: string, x = 0, y = 0, s = 1) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M4 24q12-13 28-4l11-8v24l-11-8q-16 9-28-4z" fill={body} />
    <path d="M14 19q9-3 18 2M17 17l3 4M23 16l3 5" fill="none" />
    <circle cx="11" cy="22" r="1.6" fill={LINE} stroke="none" />
  </g>
);
const leaf = (cx: number, cy: number, turn: number, fill: string) => (
  <g transform={`rotate(${turn} ${cx} ${cy})`}>
    <path d={`M${cx} ${cy}q-12-6-9-18q3-6 9-3q6-3 9 3q3 12-9 18z`} fill={fill} />
    <path d={`M${cx} ${cy}v-18`} fill="none" />
  </g>
);
const bean = (x: number, y: number, turn: number, fill: string) => (
  <path key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${turn})`} d="M-7 0q0-6 7-5q7 1 7 5t-5 4q-2-2-4 0q-5 0-5-4z" fill={fill} />
);

const ART: Record<string, React.ReactNode> = {
  'red-rice': <>{bowl('#a5523c')}{grains('#c9806a', '#7c3727')}</>,
  'white-rice': <>{bowl('#f4efe2')}{grains('#fffdf6', '#a99f88')}</>,
  'string-hoppers': (
    <>
      <ellipse cx="24" cy="36" rx="20" ry="6" fill="#7f9b62" />
      {[30, 24].map((y) => (
        <g key={y}>
          <ellipse cx="24" cy={y} rx="15" ry="6" fill="#fbf6e9" />
          <path d={`M12 ${y}q6-6 12 0t12 0M15 ${y + 3}q5-5 9 0t9 0`} fill="none" strokeWidth="0.8" />
        </g>
      ))}
    </>
  ),
  kurakkan: <>{bowl('#7c4a3a')}{dots('#4c2a22', 2.4)}</>,
  roti: (
    <>
      <ellipse cx="24" cy="29" rx="19" ry="11" fill="#c7955a" />
      <ellipse cx="24" cy="23" rx="19" ry="11" fill="#e2b577" />
      <g fill="#9a6534" stroke="none"><circle cx="17" cy="21" r="2" /><circle cx="28" cy="18" r="1.5" /><circle cx="31" cy="26" r="2.4" /><circle cx="21" cy="28" r="1.3" /></g>
    </>
  ),
  oats: <>{bowl('#e8d6ac')}{grains('#f3e6c4', '#a8894f')}</>,
  'sweet-potato': (
    <>
      <path d="M4 30q10-20 30-14q12 6 8 12q-8 10-22 9T4 30z" fill="#9d4a5c" />
      <ellipse cx="36" cy="25" rx="6" ry="8" fill="#f0a35c" transform="rotate(-20 36 25)" />
    </>
  ),
  potato: (
    <>
      <path d="M8 27q0-14 17-14t17 12q-2 13-17 13T8 27z" fill="#d6ae6d" />
      <g fill="#8d6b39" stroke="none"><circle cx="18" cy="22" r="1.4" /><circle cx="29" cy="30" r="1.6" /><circle cx="33" cy="21" r="1.1" /></g>
    </>
  ),
  dhal: <>{bowl('#e9a53d')}<path d="M16 22q6-4 10 0t9-1" fill="none" stroke="#b4521f" strokeWidth="1.6" />{leaf(31, 24, 40, '#4f7a3c')}</>,
  chickpeas: <>{bowl('#d3a662')}{dots('#eccb8a', 3.4)}</>,
  'kidney-beans': <g>{[[16, 16, -20], [31, 17, 25], [13, 29, 30], [27, 29, -15], [39, 30, 45], [20, 40, 5]].map(([x, y, t]) => bean(x, y, t, '#8e2f2c'))}</g>,
  soya: (
    <>
      <path d="M8 22l14-8l18 6l-14 9z" fill="#fbf4df" />
      <path d="M8 22v12l18 8V29z" fill="#e9dcb8" />
      <path d="M26 29v13l14-9V20z" fill="#d9c99c" />
    </>
  ),
  egg: (
    <>
      <path d="M6 28q-2-14 14-13q8-6 16 2q10 8 4 16q-6 9-18 6Q8 42 6 28z" fill="#fffdf6" />
      <circle cx="24" cy="27" r="8" fill="#f2ae2e" />
    </>
  ),
  mackerel: fish('#7f97a8'),
  sardines: <>{fish('#a9b9c4', 2, -5, 0.7)}{fish('#93a7b5', 10, 14, 0.7)}</>,
  chicken: (
    <>
      <path d="M12 12q14-8 22 4t-6 20q-6 2-10-4q-14-4-6-20z" fill="#c9803f" />
      <path d="M26 32l8 8" fill="none" strokeWidth="5" stroke="#f2e8d2" />
      <g fill="#f2e8d2"><circle cx="35" cy="42" r="3.4" /><circle cx="37" cy="38" r="3.4" /></g>
    </>
  ),
  milk: (
    <>
      <path d="M14 8h20l-3 34H17z" fill="#eaf1f4" />
      <path d="M15 17h18l-2 24H17z" fill="#fffdf8" />
    </>
  ),
  spinach: <>{leaf(24, 42, -32, '#3f6b36')}{leaf(24, 42, 32, '#4d7d3f')}{leaf(24, 40, 0, '#5c8f45')}</>,
  gotukola: (
    <g>
      <path d="M24 44L12 24M24 44V18M24 44l13-18" fill="none" stroke="#4f7a3c" strokeWidth="1.8" />
      {[[12, 20], [24, 13], [37, 22]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="8.5" fill="#6c9f4b" />
          <path d={`M${x} ${y + 8}V${y}M${x} ${y}l-6-4M${x} ${y}l6-4M${x} ${y}V${y - 7}`} fill="none" strokeWidth="0.7" />
        </g>
      ))}
    </g>
  ),
  carrot: (
    <>
      <path d="M18 16q8-5 14 1L13 44q-3 1-3-2z" fill="#e3782c" />
      <path d="M19 26l5 3M16 33l4 2" fill="none" />
      <path d="M26 15q-2-10 2-12M29 16q4-10 10-10M31 18q8-4 12 1" fill="none" stroke="#4f7a3c" strokeWidth="2.6" />
    </>
  ),
  broccoli: (
    <>
      <path d="M20 24h9l-2 18h-6z" fill="#a9c077" />
      <g fill="#4e7d3a"><circle cx="14" cy="21" r="8" /><circle cx="34" cy="21" r="8" /><circle cx="24" cy="15" r="10" /><circle cx="24" cy="25" r="6" /></g>
    </>
  ),
  mushrooms: (
    <>
      <path d="M14 26h8v14h-8zM31 32h6v10h-6z" fill="#efe3c8" />
      <path d="M4 27q2-17 14-17t14 17z" fill="#b98a62" />
      <path d="M24 33q2-11 10-11t10 11z" fill="#cfa47c" />
    </>
  ),
  mango: (
    <>
      <path d="M12 34Q2 18 22 11q18-4 20 11q-1 18-18 19q-8 0-12-7z" fill="#eea52f" />
      <path d="M30 13q10 3 10 12q-6-2-10-12z" fill="#d35b3a" stroke="none" />
      <path d="M26 11q2-6 8-7q0 6-8 7z" fill="#4f7a3c" />
    </>
  ),
  papaya: (
    <>
      <path d="M6 26q4-18 22-16t15 16q-6 14-21 13T6 26z" fill="#ef8a3c" />
      <ellipse cx="25" cy="25" rx="11" ry="6" fill="#d9672b" />
      <g fill={LINE} stroke="none">{[[20, 25], [24, 23], [28, 25], [24, 27], [31, 24]].map(([x, y]) => <circle key={x + y} cx={x} cy={y} r="1.6" />)}</g>
    </>
  ),
  banana: (
    <>
      <path d="M6 14q4 26 36 22l1-5Q18 30 12 12z" fill="#f1cd45" />
      <path d="M6 14l1-6l5 1v3" fill="#8a6a2a" />
    </>
  ),
  orange: (
    <>
      <circle cx="24" cy="27" r="15" fill="#ee8a25" />
      <path d="M24 12q3-8 12-7q-3 8-12 7z" fill="#4f7a3c" />
      <g fill="#b96312" stroke="none"><circle cx="18" cy="24" r="0.9" /><circle cx="29" cy="31" r="0.9" /><circle cx="27" cy="21" r="0.9" /></g>
    </>
  ),
  cashews: (
    <g fill="#e9cf9b">
      {[[14, 17, 0], [30, 22, 60], [18, 33, -40]].map(([x, y, t]) => <path key={x} transform={`translate(${x} ${y}) rotate(${t})`} d="M-9 2q2-12 14-9q5 2 3 6q-2 3-6 1q-4-1-4 4q-1 5-5 4t-2-6z" />)}
    </g>
  ),
  peanuts: (
    <g fill="#d2a468">
      {[[17, 18, -30], [29, 32, 35]].map(([x, y, t]) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${t})`}>
          <path d="M-13 0q0-8 8-7q4 3 8 0q10-1 10 7t-10 7q-4-3-8 0q-8 1-8-7z" />
          <path d="M-9-2l4 4M5-2l4 4" fill="none" strokeWidth="0.7" />
        </g>
      ))}
    </g>
  ),
  coconut: (
    <>
      <path d="M5 24a19 19 0 0 0 38 0z" fill="#7a4e32" />
      <ellipse cx="24" cy="24" rx="19" ry="9" fill="#7a4e32" />
      <ellipse cx="24" cy="24" rx="15" ry="6.5" fill="#fffdf6" />
      <ellipse cx="24" cy="24.5" rx="8" ry="3.2" fill="#e8e1cf" stroke="none" />
    </>
  ),
};

export const hasFoodArt = (id: string) => id in ART;

export function FoodArt({ id, className = 'size-10' }: { id: string; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={`shrink-0 ${className}`} stroke={LINE} strokeWidth="1" strokeLinejoin="round" strokeLinecap="round">
      {ART[id]}
    </svg>
  );
}
