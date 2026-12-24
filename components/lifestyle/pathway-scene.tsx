/** The diagram for one stage of a nutrient's road, drawn only from that stage's own definition. */
import { useState } from 'react';
import { PLACE_NAME, describePicture, type PathwayStage, type Picture } from '@/lib/lifestyle/pathways';

const INK = '#181a33', TEAL = '#0a626e', RUST = '#b3381a', PAPER = '#fbf6ee';
const T = ({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: React.ReactNode; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="12" fill={INK}>{children}</text>
);
const line = { stroke: INK, strokeWidth: 1.2, fill: 'none' } as const;
const drift = (dx: number, dy: number, i: number) => ({ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${(i % 4) * 0.45}s` }) as React.CSSProperties;

/** Dots that move when someone presses the button. They show direction only, never an amount or a speed. */
const Dots = ({ at, move }: { at: [number, number][]; move: [number, number] }) => (
  <>{at.map(([x, y], i) => <circle key={i} className="flow" cx={x} cy={y} r="4" fill={RUST} style={drift(move[0], move[1], i)} />)}</>
);
const gutWalls = <path {...line} d="M0 34 Q80 20 160 34 T320 34 M0 122 Q80 136 160 122 T320 122" />;
const strands = (points: number[][]) =>
  points.map(([x, y], i) => <path key={i} className="flow" style={drift(24, 0, i)} d={`M${x} ${y} q10 -10 20 0 t20 0`} stroke={RUST} strokeWidth="3" fill="none" />);
/** A vessel wall of sealed cells with a gap for one transporter. */
const wall = (
  <>
    {[2, 56, 188, 242].map((x) => <rect key={x} x={x} y="66" width="52" height="30" rx="6" fill={PAPER} stroke={INK} strokeWidth="1.2" />)}
    <rect x="110" y="66" width="20" height="30" fill={PAPER} stroke={INK} /><rect x="166" y="66" width="20" height="30" fill={PAPER} stroke={INK} />
    <path d="M132 58 h14 v18 l5 5 -5 5 v18 h-14 z M164 58 h-14 v18 l-5 5 5 5 v18 h14 z" fill={TEAL} fillOpacity="0.25" stroke={TEAL} />
    <T x={8} y={30} anchor="start">Blood</T><T x={8} y={140} anchor="start">Brain</T>
  </>
);
const cell = <path {...line} fill={PAPER} d="M70 84 Q70 34 160 36 Q256 34 252 84 Q254 134 160 134 Q68 136 70 84 Z" />;

function draw(p: Picture): React.ReactNode {
  switch (p.draw) {
    case 'meal':
      return (
        <>
          <ellipse cx="160" cy="86" rx="104" ry="56" fill={PAPER} stroke={INK} strokeWidth="1.2" /><ellipse cx="160" cy="84" rx="78" ry="40" fill="none" stroke={INK} strokeOpacity="0.35" />
          <path d="M104 90 q26 -40 56 -6 z" fill={PAPER} stroke={INK} />{[[118, 82], [128, 76], [138, 80], [126, 86], [144, 86]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="4" ry="2" fill="none" stroke={INK} />)}
          <circle cx="196" cy="70" r="14" fill={RUST} fillOpacity="0.35" stroke={RUST} />
          <path d="M164 104 q14 -18 30 -4 q-14 16 -30 4 m6 -2 l18 -2" fill={TEAL} fillOpacity="0.2" stroke={TEAL} />
          <T x={160} y={18}>Food, not yet digested</T>
        </>
      );
    case 'cut':
      return (
        <>
          {gutWalls}
          {[30, 48, 66, 84].map((x) => <circle key={x} cx={x} cy="78" r="9" fill={PAPER} stroke={RUST} strokeWidth="1.6" />)}
          <path stroke={TEAL} strokeWidth="1.6" fill="none" d="M108 78 H170 m-7-5 l7 5-7 5 M124 60 l10 36 M134 60 l-10 36" />
          <Dots at={[[200, 62], [228, 90], [254, 68], [282, 88]]} move={[16, 0]} />
          <T x={57} y={104}>{p.from}</T><T x={140} y={52}>Enzymes cut</T><T x={244} y={112}>{p.to.length > 18 ? 'Small pieces' : p.to}</T>
        </>
      );
    case 'release':
      return (
        <>
          {gutWalls}
          <path d="M40 70 q30 -22 62 -2 q14 28 -18 36 q-40 8 -44 -34 z" fill={PAPER} stroke={INK} />
          {[[60, 72], [84, 80], [66, 94]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill={RUST} />)}
          <Dots at={[[140, 72], [180, 92], [220, 66], [256, 86]]} move={[20, 0]} />
          <T x={70} y={58}>Food</T><T x={216} y={112}>{p.what}, still whole</T>
        </>
      );
    case 'absorb':
      return (
        <>
          <path {...line} d="M0 82 H40 Q52 38 64 82 H104 Q116 38 128 82 H168 Q180 38 192 82 H232 Q244 38 256 82 H320" />
          <path {...line} d="M0 118 H320 M0 144 H320" strokeDasharray={p.into === 'lymph' ? '6 4' : undefined} />
          <Dots at={[[84, 36], [148, 30], [212, 38], [276, 32]]} move={[0, 94]} />
          <T x={160} y={16}>Inside the gut: {p.what.length > 18 ? 'small pieces' : p.what.toLowerCase()}</T><T x={300} y={72} anchor="end">Gut wall</T>
          <T x={20} y={136} anchor="start">{p.into === 'blood' ? 'Blood vessel' : 'Lymph vessel'}</T>
          {p.into === 'lymph' && <T x={300} y={158} anchor="end">joins the blood later</T>}
        </>
      );
    case 'intact':
      return (
        <>
          {gutWalls}
          {strands([[40, 66], [86, 92], [150, 70], [214, 96], [236, 62]])}
          <T x={160} y={16}>Small intestine</T><T x={160} y={154}>Fibre passes through uncut</T>
        </>
      );
    case 'ferment':
      return (
        <>
          {gutWalls}
          {strands([[40, 66], [120, 96], [196, 62], [250, 100]])}
          {[[92, 62], [106, 72], [172, 90], [242, 68], [66, 98], [216, 108]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="5" fill={TEAL} fillOpacity="0.3" stroke={TEAL} />)}
          <T x={160} y={16}>Large intestine</T><T x={60} y={56}>Fibre</T><T x={160} y={154}>Microbes ferment some of it</T>
        </>
      );
    case 'blood':
      return (
        <>
          <path {...line} d="M0 52 H320 M0 110 H320" />
          <Dots at={[[24, 70], [66, 92], [108, 74], [150, 90], [192, 68], [234, 88], [276, 76]]} move={[30, 0]} />
          <T x={160} y={36}>Blood vessel</T><T x={160} y={132}>{p.what}</T>
        </>
      );
    case 'redcells':
      return (
        <>
          <path {...line} d="M0 52 H320 M0 110 H320" />
          {[34, 96, 158, 220, 282].map((x, i) => <ellipse key={x} className="flow" style={drift(26, 0, i)} cx={x} cy={i % 2 ? 72 : 90} rx="18" ry="10" fill={RUST} fillOpacity="0.5" stroke={RUST} />)}
          <T x={160} y={36}>Blood vessel</T><T x={160} y={132}>Red blood cells carry oxygen</T>
        </>
      );
    case 'body':
      return (
        <>
          {[[62, 'Stored'], [258, 'Used for energy']].map(([x, text]) => (
            <g key={text}><rect x={Number(x) - 54} y="96" width="108" height="34" fill={PAPER} stroke={INK} strokeWidth="1.2" /><T x={Number(x)} y={117}>{text}</T></g>
          ))}
          <rect x="112" y="24" width="96" height="30" fill={PAPER} stroke={RUST} strokeWidth="1.2" /><T x={160} y={44}>Fat</T>
          <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M140 56 L80 92 m3-9 l-3 9 10-1 M180 56 L240 92 m-10-1 l10 1-3-9" />
        </>
      );
    case 'gate':
      return (
        <>
          {wall}
          <Dots at={[[148, 26], [148, 44]]} move={[0, 82]} />
          <T x={200} y={40} anchor="start">{p.what}</T><T x={196} y={128} anchor="start">Transporter</T>
        </>
      );
    case 'shared-gate':
      return (
        <>
          {wall}
          <circle cx="148" cy="44" r="5" fill={RUST} /><rect x="120" y="36" width="10" height="10" fill={TEAL} /><path d="M176 46 l6 -11 6 11 z" fill={INK} />
          <circle cx="104" cy="50" r="5" fill={RUST} /><rect x="196" y="40" width="10" height="10" fill={TEAL} />
          <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M148 106 V132 m-4-6 l4 6 4-6" />
          <T x={228} y={30}>Different amino acids</T><T x={222} y={128}>One transporter</T>
        </>
      );
    case 'fuel':
      return (
        <>
          {cell}
          <Dots at={[[30, 84], [52, 84]]} move={[60, 0]} />
          <circle cx="150" cy="88" r="20" fill={TEAL} fillOpacity="0.2" stroke={TEAL} />
          <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M176 88 H222 m-7-5 l7 5-7 5" />
          <T x={34} y={70}>Glucose</T><T x={160} y={24}>Brain cell</T><T x={210} y={74}>Energy</T>
        </>
      );
    case 'signal':
      return (
        <>
          <path {...line} d="M0 62 H70 Q92 62 96 38 Q138 30 142 80 Q138 130 96 122 Q92 98 70 98 H0" />
          <path {...line} d="M320 50 H250 Q226 50 220 32 Q176 40 176 80 Q176 120 220 128 Q226 110 250 110 H320" />
          {[[112, 60], [120, 82], [108, 100]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="8" fill={PAPER} stroke={TEAL} strokeWidth="1.2" />)}
          <Dots at={[[150, 62], [156, 78], [150, 96]]} move={[16, 0]} />
          <T x={48} y={84}>Sending cell</T><T x={272} y={84}>Receiving cell</T><T x={160} y={150}>Gap with messengers</T>
        </>
      );
    case 'membrane':
      return (
        <>
          {Array.from({ length: 15 }, (_, i) => 13 + i * 21).map((x, i) => {
            const dha = i % 5 === 2;
            return (
              <g key={x} stroke={dha ? RUST : INK} strokeWidth={dha ? 1.8 : 1}>
                <path d={dha ? `M${x - 2} 50 q-7 10 3 14 q8 5 -2 12 M${x + 3} 50 q8 9 0 14` : `M${x - 2} 50 V76 M${x + 3} 50 V76`} fill="none" />
                <path d={`M${x - 2} 110 V84 M${x + 3} 110 V84`} fill="none" />
                <circle cx={x} cy="44" r="6.5" fill={dha ? RUST : PAPER} /><circle cx={x} cy="116" r="6.5" fill={PAPER} stroke={INK} />
              </g>
            );
          })}
          <T x={160} y={24}>Outside the cell</T><T x={160} y={140}>Inside the cell</T><T x={160} y={156}>Curly tails: DHA</T>
        </>
      );
    case 'helpers':
      return (
        <>
          {cell}
          <path d="M126 62 h52 v18 l-12 8 12 8 v18 h-52 z" fill={TEAL} fillOpacity="0.2" stroke={TEAL} />
          <circle cx="174" cy="88" r="8" fill={RUST} />
          <T x={160} y={24}>Inside a cell</T><T x={120} y={92} anchor="end">Enzyme</T><T x={188} y={92} anchor="start">B vitamin</T><T x={160} y={154}>Helping it work</T>
        </>
      );
    case 'oxygen':
      return (
        <>
          <path {...line} d="M0 26 H320 M0 74 H320" />
          {[40, 108, 212, 280].map((x, i) => <ellipse key={x} className="flow" style={drift(20, 0, i)} cx={x} cy="50" rx="16" ry="9" fill={RUST} fillOpacity="0.5" stroke={RUST} />)}
          <path stroke={TEAL} strokeWidth="1.6" fill="none" d="M160 62 V104 m-4-6 l4 6 4-6" />
          <path {...line} fill={PAPER} d="M100 130 Q160 92 220 130 Q160 156 100 130" />
          <T x={160} y={16}>Blood</T><T x={172} y={94} anchor="start">Oxygen</T><T x={160} y={134}>Brain cell</T>
        </>
      );
  }
}

export function PathwayScene({ stage }: { stage: PathwayStage }) {
  const [playing, setPlaying] = useState(false);
  const words = describePicture(stage.picture);
  return (
    <figure className="border border-anatomy/20 bg-panel p-3" data-playing={playing || undefined}>
      <figcaption className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-mute">
        <span>{PLACE_NAME[stage.place]}. Conceptual diagram, not to scale.</span>
        {words.moves && (
          <button className="chip motion-reduce:hidden" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
            {playing ? 'Stop the movement' : 'Show the movement'}
          </button>
        )}
      </figcaption>
      <svg viewBox="0 0 320 160" role="img" aria-label={words.label} className="mx-auto max-h-[44svh] w-full">{draw(stage.picture)}</svg>
      <p className="mt-1 text-[13.5px] leading-relaxed">{words.caption}</p>
    </figure>
  );
}
