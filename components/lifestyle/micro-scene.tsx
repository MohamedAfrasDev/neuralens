/**
 * Small labelled drawings of things far too small, or too abstract, for the 3D model. Each says what
 * kind of picture it is, so none can be mistaken for anatomy or for a measurement.
 */
import { useState } from 'react';
import type { MicroScene as SceneId } from '@/lib/lifestyle/types';

const INK = '#181a33', TEAL = '#0a626e', RUST = '#b3381a', PAPER = '#fbf6ee';
const T = ({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="12" fill={INK}>{children}</text>
);
const line = { stroke: INK, strokeWidth: 1.2, fill: 'none' } as const;

/** Dots that move when someone presses Play. They show direction only, never an amount or a speed. */
const Dots = ({ at, move }: { at: [number, number][]; move: [number, number] }) => (
  <>
    {at.map(([x, y], i) => (
      <circle key={i} className="flow" cx={x} cy={y} r="4" fill={RUST} style={{ '--dx': `${move[0]}px`, '--dy': `${move[1]}px`, animationDelay: `${(i % 4) * 0.45}s` } as React.CSSProperties} />
    ))}
  </>
);

interface Scene {
  kind: string;
  /** What a reader should take away. */
  objective: string;
  label: string;
  note: string;
  draw: React.ReactNode;
  moves?: boolean;
}

const SCENES: Record<SceneId, Scene> = {
  digestion: {
    kind: 'Conceptual diagram', objective: 'Food is taken apart before the body can use it.', moves: true,
    label: 'A large food molecule in the gut is cut into small separate pieces.',
    note: 'Enzymes in the gut cut large food molecules into small ones.',
    draw: (
      <>
        <path {...line} d="M0 40 Q80 24 160 40 T320 40 M0 120 Q80 136 160 120 T320 120" />
        {[34, 52, 70, 88].map((x) => <circle key={x} cx={x} cy="80" r="9" fill={PAPER} stroke={RUST} strokeWidth="1.6" />)}
        <path stroke={TEAL} strokeWidth="1.6" fill="none" d="M108 80 H160 m-7-5 l7 5-7 5 M122 62 l10 36 M132 62 l-10 36" />
        <Dots at={[[196, 66], [222, 92], [250, 70], [278, 90]]} move={[16, 0]} />
        <T x={62} y={106}>Large molecule</T><T x={136} y={58}>Cut</T><T x={238} y={108}>Small pieces</T>
      </>
    ),
  },
  absorption: {
    kind: 'Conceptual diagram', objective: 'Small pieces pass through the gut wall into the blood.', moves: true,
    label: 'The folded wall of the small intestine. Small pieces pass from the gut through the wall into a blood vessel below.',
    note: 'The wall of the small intestine is folded into many tiny fingers, which gives it a very large surface.',
    draw: (
      <>
        <path {...line} d="M0 86 H40 Q52 40 64 86 H104 Q116 40 128 86 H168 Q180 40 192 86 H232 Q244 40 256 86 H320" />
        <path {...line} d="M0 122 H320 M0 150 H320" />
        <Dots at={[[84, 40], [148, 34], [212, 42], [276, 36]]} move={[0, 96]} />
        <T x={160} y={16}>Inside the gut</T><T x={300} y={74} anchor="end">Gut wall</T><T x={20} y={141} anchor="start">Blood</T>
      </>
    ),
  },
  gut: {
    kind: 'Conceptual diagram', objective: 'Some food stays in the gut, where microbes use part of it.', moves: true,
    label: 'The large intestine with strands of fibre and microbes. Nothing passes on to the brain.',
    note: 'Fibre stays inside the gut. Microbes in the large intestine use some of it.',
    draw: (
      <>
        <path {...line} d="M0 34 Q40 20 80 34 T160 34 T240 34 T320 34 M0 126 Q40 140 80 126 T160 126 T240 126 T320 126" />
        {[[40, 70], [120, 96], [196, 66], [262, 100]].map(([x, y]) => <path key={x} d={`M${x} ${y} q10 -10 20 0 t20 0`} stroke={RUST} strokeWidth="3" fill="none" />)}
        {[[92, 66], [106, 74], [172, 92], [246, 66], [66, 100], [224, 108]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="9" ry="5" fill={TEAL} fillOpacity="0.3" stroke={TEAL} />)}
        <T x={160} y={16}>Large intestine</T><T x={60} y={60}>Fibre</T><T x={172} y={112}>Microbes</T>
      </>
    ),
  },
  neuron: {
    kind: 'Cellular illustration', objective: 'A brain cell receives, decides whether to pass a signal on, and sends it.', moves: true,
    label: 'One nerve cell: branching dendrites receive, the cell body holds the nucleus, and a long axon carries signals to endings.',
    note: 'A nerve cell is a living cell that needs fuel and oxygen all the time. This is a simplified drawing of one.',
    draw: (
      <>
        <path {...line} d="M70 80 L30 48 M42 58 L20 66 M70 80 L24 96 M70 80 L40 126 M52 109 L22 120 M70 80 L62 30" />
        <circle cx="78" cy="80" r="22" fill={PAPER} stroke={INK} strokeWidth="1.2" /><circle cx="78" cy="80" r="8" fill={TEAL} fillOpacity="0.35" />
        <path {...line} d="M100 80 H258 M258 80 L292 56 M258 80 L298 82 M258 80 L290 108" />
        {[126, 168, 210].map((x) => <rect key={x} x={x} y="72" width="32" height="16" rx="8" fill={PAPER} stroke={INK} />)}
        <Dots at={[[104, 80], [140, 80], [176, 80]]} move={[76, 0]} />
        <T x={36} y={20}>Receives</T><T x={80} y={120}>Cell body</T><T x={184} y={64}>Axon</T><T x={280} y={136}>Sends on</T>
      </>
    ),
  },
  transport: {
    kind: 'Molecular illustration', objective: 'Some things cross a wall only by being carried.', moves: true,
    label: 'A carrier protein in a cell membrane takes a molecule from the blood side to the brain side.',
    note: 'A carrier is a protein that sits in the wall and moves chosen molecules across. Others are turned away.',
    draw: (
      <>
        {Array.from({ length: 15 }, (_, i) => 13 + i * 21).filter((x) => x < 120 || x > 196).map((x) => (
          <g key={x} stroke={INK}><path d={`M${x} 68 V98`} /><circle cx={x} cy="66" r="6" fill={PAPER} /><circle cx={x} cy="100" r="6" fill={PAPER} /></g>
        ))}
        <path d="M128 56 h22 v18 l8 9 -8 9 v18 h-22 z M192 56 h-22 v18 l-8 9 8 9 v18 h22 z" fill={TEAL} fillOpacity="0.25" stroke={TEAL} />
        <Dots at={[[160, 36], [160, 52]]} move={[0, 78]} />
        <T x={60} y={32}>Blood side</T><T x={60} y={140}>Brain side</T><T x={240} y={46}>Carrier</T>
      </>
    ),
  },
  synapse: {
    kind: 'Molecular illustration', objective: 'Brain cells signal to each other across a tiny gap.', label: 'Two brain cells almost touch. One releases messengers into the gap, and the other has places that receive them.',
    note: 'Cells signal across a tiny gap called a synapse. Experience can make a synapse stronger or weaker.',
    draw: (
      <>
        <path {...line} d="M0 62 H70 Q92 62 96 38 Q138 30 142 80 Q138 130 96 122 Q92 98 70 98 H0" />
        <path {...line} d="M320 50 H250 Q226 50 220 32 Q176 40 176 80 Q176 120 220 128 Q226 110 250 110 H320" />
        {[[112, 60], [120, 82], [108, 100]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="8" fill={PAPER} stroke={TEAL} strokeWidth="1.2" />)}
        {[[152, 62], [160, 78], [153, 96], [165, 108]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="2.6" fill={RUST} />)}
        {[60, 80, 100].map((y) => <path key={y} d={`M174 ${y - 6} h8 v12 h-8`} stroke={TEAL} strokeWidth="2" fill="none" />)}
        <T x={48} y={84}>Sending cell</T><T x={272} y={84}>Receiving cell</T><T x={160} y={150}>Gap with messengers</T>
        <path {...line} d="M160 138 V114" strokeOpacity="0.5" />
      </>
    ),
  },
  vessel: {
    kind: 'Conceptual diagram', objective: 'Blood delivers what cells need and takes waste away.', moves: true, label: 'A blood vessel carrying red blood cells beside a brain cell. Oxygen and glucose go out, and carbon dioxide comes back.',
    note: 'Blood brings oxygen and glucose and carries carbon dioxide away. No amounts are shown.',
    draw: (
      <>
        <path {...line} d="M0 34 H320 M0 86 H320" />
        {[30, 92, 154, 216, 278].map((x, i) => <ellipse key={x} className="flow" style={{ '--dx': '30px', '--dy': '0px' } as React.CSSProperties} cx={x} cy={i % 2 ? 54 : 66} rx="15" ry="8" fill={RUST} fillOpacity="0.55" stroke={RUST} />)}
        <T x={160} y={24}>Blood vessel</T>
        <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M110 90 V116 M106 111 l4 6 4-6 M210 118 V92 M206 97 l4-6 4 6" />
        <T x={104} y={112} anchor="end">Oxygen, glucose</T><T x={218} y={112} anchor="start">Carbon dioxide</T>
        <path {...line} d="M128 140 Q160 112 192 140 Q160 156 128 140" /><T x={160} y={142}>Cell</T>
      </>
    ),
  },
  barrier: {
    kind: 'Molecular illustration', objective: 'The brain lets some things in from the blood and keeps others out.', label: 'Cells of a vessel wall sit tightly side by side. A door in one of them lets a chosen nutrient through; another substance is kept out.',
    note: 'The wall of the brain’s small vessels is tightly joined. Doors and carriers let chosen things in.',
    draw: (
      <>
        <T x={160} y={16}>Blood</T><T x={160} y={152}>Brain</T>
        {[0, 82, 164, 246].map((x) => <rect key={x} x={x + 2} y="62" width="74" height="34" rx="6" fill={PAPER} stroke={INK} strokeWidth="1.2" />)}
        <rect x="108" y="58" width="22" height="42" fill={TEAL} fillOpacity="0.25" stroke={TEAL} />
        <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M119 34 V126 M115 120 l4 6 4-6" />
        <circle cx="119" cy="40" r="5" fill={RUST} /><circle cx="119" cy="112" r="5" fill={RUST} />
        <path stroke={INK} strokeWidth="1.2" fill="none" d="M208 30 Q208 52 224 52 Q240 52 240 34" /><rect x="203" y="24" width="10" height="10" fill={INK} fillOpacity="0.4" />
        <T x={134} y={120} anchor="start">Let in by a door</T><T x={248} y={42} anchor="start">Kept out</T>
      </>
    ),
  },
  membrane: {
    kind: 'Molecular illustration', objective: 'The skin of a cell is made partly of fats from food.', label: 'A cell membrane: two rows of fat molecules with heads outward and tails inward.',
    note: 'The skin of a cell is a double layer of fats. DHA is one of the fats in it.',
    draw: (
      <>
        {Array.from({ length: 15 }, (_, i) => 13 + i * 21).map((x, i) => {
          const dha = i % 5 === 2;
          return (
            <g key={x} stroke={dha ? RUST : INK} strokeWidth={dha ? 1.8 : 1}>
              <path d={dha ? `M${x - 2} 50 q-7 10 3 14 q8 5 -2 12 M${x + 3} 50 q8 9 0 14` : `M${x - 2} 50 V76 M${x + 3} 50 V76`} fill="none" />
              <path d={`M${x - 2} 110 V84 M${x + 3} 110 V84`} fill="none" />
              <circle cx={x} cy="44" r="6.500" fill={dha ? RUST : PAPER} /><circle cx={x} cy="116" r="6.500" fill={PAPER} stroke={INK} />
            </g>
          );
        })}
        <T x={160} y={24}>Outside the cell</T><T x={160} y={146}>Inside the cell</T>
      </>
    ),
  },
  loop: {
    kind: 'Conceptual diagram', objective: 'Moving is a loop of sending, feeling and correcting.', label: 'A loop. The brain sends a movement, the muscles act, the body feels it, and the brain corrects the next one.',
    note: 'Moving is a loop: send, act, feel, correct. It is not one straight path.',
    draw: (
      <>
        {([[160, 26, 'Brain sends'], [262, 80, 'Muscles act'], [160, 134, 'Body feels'], [58, 80, 'Brain corrects']] as const).map(([x, y, text]) => (
          <g key={text}><rect x={x - 48} y={y - 15} width="96" height="30" fill={PAPER} stroke={INK} strokeWidth="1.2" /><T x={x} y={y + 4}>{text}</T></g>
        ))}
        <path stroke={TEAL} strokeWidth="1.6" fill="none" d="M212 30 Q254 34 260 60 M256 54 l4 7 4-7 M260 98 Q254 128 214 134 M221 130 l-8 4 8 4 M106 134 Q64 128 60 100 M56 106 l4-7 4 7 M60 62 Q66 34 106 28 M99 25 l8 3-7 5" />
      </>
    ),
  },
  stress: {
    kind: 'Conceptual diagram', objective: 'A challenge sets off a fast route and a slower one.', label: 'Several brain areas share information about a challenge. A fast route uses nerves and a slower route uses hormones. Both reach the body, and signals come back.',
    note: 'The areas talk to each other. How much each route is used depends on the challenge.',
    draw: (
      <>
        {([[52, 28, 'Amygdala'], [160, 28, 'Prefrontal'], [268, 28, 'Hippocampus'], [160, 76, 'Hypothalamus'], [84, 128, 'Nerves: fast'], [236, 128, 'Hormones: slower']] as const).map(([x, y, text]) => (
          <g key={text}><rect x={x - 50} y={y - 14} width="100" height="28" fill={y > 100 ? PAPER : '#fffdf9'} stroke={y > 100 ? RUST : INK} strokeWidth="1.2" /><T x={x} y={y + 4}>{text}</T></g>
        ))}
        <path stroke={TEAL} strokeWidth="1.3" fill="none" d="M102 28 H110 M210 28 H218 M74 42 L118 64 M160 42 V62 M246 42 L202 64" />
        <path stroke={RUST} strokeWidth="1.5" fill="none" d="M138 90 L104 113 M182 90 L216 113" />
        <path stroke={TEAL} strokeWidth="1.2" strokeDasharray="4 3" fill="none" d="M286 128 H312 V76 H212 M219 72 l-8 4 8 4" />
        <T x={272} y={90}>signals back</T>
      </>
    ),
  },
  practice: {
    kind: 'Conceptual diagram', objective: 'Practice repeats a cycle on several days.', label: 'Try, notice, adjust, try again, on several days.',
    note: 'Practice is a cycle repeated over days. The drawing shows the idea and not a rate of learning.',
    draw: (
      <>
        {['Try', 'Notice', 'Adjust', 'Try again'].map((text, i) => (
          <g key={text}>
            <circle cx={44 + i * 77} cy="66" r="30" fill={PAPER} stroke={i === 3 ? RUST : INK} strokeWidth="1.2" /><T x={44 + i * 77} y={70}>{text}</T>
            {i < 3 && <path stroke={TEAL} strokeWidth="1.5" fill="none" d={`M${76 + i * 77} 66 h12 m-5-4 l5 4-5 4`} />}
          </g>
        ))}
        <path stroke={TEAL} strokeWidth="1.3" strokeDasharray="4 3" fill="none" d="M275 100 Q160 146 46 102 M52 108 l-7-7 9 0" /><T x={160} y={146}>another day</T>
      </>
    ),
  },
};

export function MicroScene({ id, piece }: { id: SceneId; piece?: string }) {
  const s = SCENES[id];
  const [playing, setPlaying] = useState(false);
  return (
    <figure className="border border-anatomy/20 bg-panel p-3" data-playing={playing || undefined}>
      <figcaption className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-mute">
        <span>{s.kind}. Not to scale, and not part of the 3D brain.</span>
        {s.moves && (
          <button className="chip motion-reduce:hidden" aria-pressed={playing} onClick={() => setPlaying(!playing)}>
            {playing ? 'Stop the movement' : 'Show the movement'}
          </button>
        )}
      </figcaption>
      <svg viewBox="0 0 320 160" role="img" aria-label={s.label} className="mx-auto max-h-[44svh] w-full">{s.draw}</svg>
      <p className="mt-1 text-[13.5px] font-medium leading-snug">{s.objective}</p>
      <p className="mt-1 text-[13px] leading-relaxed">
        {s.note}
        {piece && (id === 'digestion' || id === 'absorption' || id === 'vessel' || id === 'transport' || id === 'barrier') && ` Here the food piece being followed is ${piece.toLowerCase()}. Dots stand for the idea, not a count.`}
      </p>
    </figure>
  );
}
