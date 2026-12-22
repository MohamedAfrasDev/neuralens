'use client';

/** Names the colours present in the current cut. */
import { describeRegion } from '@/engine/regions';
import { WHITE_MATTER_ID, baseColor } from '@/engine/section';
import { labelOf } from '@/lib/part-info';
import { useLab } from '@/lib/store';

const hex = (value: number) => `#${value.toString(16).padStart(6, '0')}`;
/** One swatch stands for all cortical regions, which each have their own hue. */
const CORTEX = 'conic-gradient(#c27a7a, #c2b87a, #7ac28a, #7a9cc2, #ac7ac2, #c27a7a)';

export function SectionLegend() {
  const axis = useLab((s) => s.view.clip.axis);
  const style = useLab((s) => s.view.sectionStyle);
  const isolated = useLab((s) => s.view.isolatedIds !== null && !s.view.focus);
  const marked = useLab((s) => s.view.selectedId !== null || s.view.highlightIds.length > 0);
  const contents = useLab((s) => s.cut);
  if (!axis || isolated || contents.length === 0) return null;

  const entries = new Map<string, string>();
  for (const id of contents) {
    if (id.startsWith('dk_')) entries.set('Cortex (one colour per region)', CORTEX);
    else if (id === WHITE_MATTER_ID) entries.set('White matter and deep tissue', hex(baseColor(id, [])));
    else {
      const label = labelOf(id);
      const name = label.includes('vent') && label !== 'ventraldc' ? 'Ventricles' : label.startsWith('cc_') ? 'Corpus callosum' : describeRegion(label).name;
      entries.set(name, hex(baseColor(id, [])));
    }
  }
  if (marked) entries.set('Selected', '#d8982f');

  return (
    <details
      open
      className="glass pointer-events-auto order-first shrink-0 px-3 py-2 text-[11.5px] lg:absolute lg:left-64 lg:top-16 lg:w-36 xl:left-72 xl:w-40"
    >
      <summary className="eyebrow cursor-pointer select-none">Section legend</summary>
      {style === 'mri' ? (
        <p className="mt-2 leading-relaxed text-mute">
          Grey values from the T1 MRI: white matter is bright, grey matter darker, fluid nearly black.
        </p>
      ) : (
        <>
          <ul className="scroll-thin mt-2 grid max-h-32 grid-cols-2 gap-x-3 gap-y-1 overflow-y-auto lg:block lg:max-h-52 lg:space-y-1">
            {[...entries].map(([name, colour]) => (
              <li key={name} className="flex items-center gap-2">
                <span aria-hidden className="size-2.5 shrink-0 rounded-sm border border-anatomy/20" style={{ background: colour }} />
                {name}
              </li>
            ))}
          </ul>
          {style === 'blend' && <p className="mt-2 text-mute">Colours are shaded by the MRI.</p>}
        </>
      )}
    </details>
  );
}
