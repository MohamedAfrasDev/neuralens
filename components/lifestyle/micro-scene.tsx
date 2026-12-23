/**
 * Small labelled drawings of things far too small, or too abstract, for the 3D model. Each says what
 * kind of picture it is, so none can be mistaken for anatomy or for a measurement.
 */
import type { MicroScene as SceneId } from '@/lib/lifestyle/types';

const INK = '#17191d', TEAL = '#1d4b57', RUST = '#8c3f1f', PAPER = '#f4f2ed';
const T = ({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize="12" fill={INK}>{children}</text>
);
const line = { stroke: INK, strokeWidth: 1.2, fill: 'none' } as const;

const SCENES: Record<SceneId, { kind: string; label: string; note: string; draw: React.ReactNode }> = {
  synapse: {
    kind: 'Molecular illustration', label: 'Two brain cells almost touch. One releases messengers into the gap, and the other has places that receive them.',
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
    kind: 'Conceptual diagram', label: 'A blood vessel carrying red blood cells beside a brain cell. Oxygen and glucose go out, and carbon dioxide comes back.',
    note: 'Blood brings oxygen and glucose and carries carbon dioxide away. No amounts are shown.',
    draw: (
      <>
        <path {...line} d="M0 34 H320 M0 86 H320" />
        {[30, 92, 154, 216, 278].map((x, i) => <ellipse key={x} cx={x} cy={i % 2 ? 54 : 66} rx="15" ry="8" fill={RUST} fillOpacity="0.55" stroke={RUST} />)}
        <T x={160} y={24}>Blood vessel</T>
        <path stroke={TEAL} strokeWidth="1.5" fill="none" d="M110 90 V116 M106 111 l4 6 4-6 M210 118 V92 M206 97 l4-6 4 6" />
        <T x={104} y={112} anchor="end">Oxygen, glucose</T><T x={218} y={112} anchor="start">Carbon dioxide</T>
        <path {...line} d="M128 140 Q160 112 192 140 Q160 156 128 140" /><T x={160} y={142}>Cell</T>
      </>
    ),
  },
  barrier: {
    kind: 'Molecular illustration', label: 'Cells of a vessel wall sit tightly side by side. A door in one of them lets a chosen nutrient through; another substance is kept out.',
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
    kind: 'Molecular illustration', label: 'A cell membrane: two rows of fat molecules with heads outward and tails inward.',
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
    kind: 'Conceptual diagram', label: 'A loop. The brain sends a movement, the muscles act, the body feels it, and the brain corrects the next one.',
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
    kind: 'Conceptual diagram', label: 'Several brain areas share information about a challenge. A fast route uses nerves and a slower route uses hormones. Both reach the body, and signals come back.',
    note: 'The areas talk to each other. How much each route is used depends on the challenge.',
    draw: (
      <>
        {([[52, 28, 'Amygdala'], [160, 28, 'Prefrontal'], [268, 28, 'Hippocampus'], [160, 76, 'Hypothalamus'], [84, 128, 'Nerves: fast'], [236, 128, 'Hormones: slower']] as const).map(([x, y, text]) => (
          <g key={text}><rect x={x - 50} y={y - 14} width="100" height="28" fill={y > 100 ? PAPER : '#fbfaf7'} stroke={y > 100 ? RUST : INK} strokeWidth="1.2" /><T x={x} y={y + 4}>{text}</T></g>
        ))}
        <path stroke={TEAL} strokeWidth="1.3" fill="none" d="M102 28 H110 M210 28 H218 M74 42 L118 64 M160 42 V62 M246 42 L202 64" />
        <path stroke={RUST} strokeWidth="1.5" fill="none" d="M138 90 L104 113 M182 90 L216 113" />
        <path stroke={TEAL} strokeWidth="1.2" strokeDasharray="4 3" fill="none" d="M286 128 H312 V76 H212 M219 72 l-8 4 8 4" />
        <T x={272} y={90}>signals back</T>
      </>
    ),
  },
  practice: {
    kind: 'Conceptual diagram', label: 'Try, notice, adjust, try again, on several days.',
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

export function MicroScene({ id }: { id: SceneId }) {
  const s = SCENES[id];
  return (
    <figure className="border border-anatomy/20 bg-panel p-3">
      <figcaption className="mb-1 text-[12px] text-mute">{s.kind}. Not to scale, and not part of the 3D brain.</figcaption>
      <svg viewBox="0 0 320 160" role="img" aria-label={s.label} className="w-full">{s.draw}</svg>
      <p className="mt-1 text-[13px] leading-relaxed">{s.note}</p>
    </figure>
  );
}
