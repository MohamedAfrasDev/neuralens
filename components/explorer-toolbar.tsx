'use client';

/** The explorer's view controls: a horizontal bar in the top-right corner, one menu per group. */
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { viewPose, type ViewDirection } from '@/engine/BrainEngine';
import { DEFAULT_STATE, PRESETS, clipPlane, type ClipAxis, type ClipState, type PresetName, type Quality, type TransparencyMode } from '@/engine/state';
import { useLab } from '@/lib/store';
import { Diagnostics } from './diagnostics';
import { Icon } from './icons';

const AXES: (ClipAxis | null)[] = [null, 'sagittal', 'coronal', 'axial'];
const CLIP_ENDS: Record<ClipAxis, [string, string]> = {
  sagittal: ['Left', 'Right'],
  coronal: ['Posterior', 'Anterior'],
  axial: ['Inferior', 'Superior'],
};
export function ExplorerToolbar() {
  const { view, patch, report, section, set, visual } = useLab();
  // The illustrations are fixed pictures: what needs a live model is left out, not shown dead.
  const live = visual === '3d';
  const patchClip = (p: Partial<ClipState>) => patch({ clip: { ...view.clip, ...p } });
  const { axis } = view.clip;
  const half = report?.dimensions.map((d) => d / 2) as [number, number, number] | undefined;
  const offset = half && clipPlane([-half[0], -half[1], -half[2]], half, view.clip)?.offset;
  const preset = (Object.keys(PRESETS) as PresetName[]).find(
    (k) => !view.isolatedIds && PRESETS[k].cortexOpacity === view.cortexOpacity && view.showSubcortical,
  );
  const appearance = view.surfaceStyle === 'atlas' ? 'Atlas' : view.sectionStyle === 'mri' ? 'MRI' : 'Anatomical';

  function setAppearance(name: string) {
    if (name === 'Atlas') patch({ surfaceStyle: 'atlas', sectionStyle: 'regions' });
    else if (name === 'Anatomical') patch({ surfaceStyle: 'anatomical', sectionStyle: 'blend' });
    // MRI grey values only exist on a cut face, so make sure there is one.
    else patch({ surfaceStyle: 'anatomical', sectionStyle: 'mri', clip: { ...view.clip, axis: axis ?? 'coronal' } });
  }

  /** The camera belongs to the stage, so view buttons go through the engine pose. */
  function look(direction: ViewDirection) {
    window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...viewPose(direction), chosen: true } }));
  }

  return (
    <div
      role="toolbar"
      aria-label="Visualization controls"
      className="glass pointer-events-auto fixed right-2 top-[3.6rem] z-30 flex max-w-[calc(100vw-1rem)] gap-0.5 p-1 text-[11.5px] short-wide:top-3 max-[379px]:right-1 max-[379px]:max-w-[calc(100vw-0.5rem)] max-[379px]:gap-0 max-[379px]:text-[11px] lg:right-4 lg:top-3 xl:text-[12.5px]"
    >
      <Menu title="Visualization">
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(PRESETS) as PresetName[]).map((name) => (
            <button key={name} className="chip capitalize" aria-pressed={preset === name} onClick={() => patch(PRESETS[name])}>
              {name}
            </button>
          ))}
        </div>
        {!live && <p className="mt-2 text-[12px] text-mute">Illustrated version: fine control of the surface needs 3D.</p>}
        {live && (
          <>
        <label className="mt-3 block text-[13px]">
          <span className="flex justify-between">
            Surface opacity <output className="tabular-nums text-accent">{Math.round(view.cortexOpacity * 100)}%</output>
          </span>
          <input type="range" min={0} max={1} step={0.01} value={view.cortexOpacity} className="w-full" aria-label="Surface opacity"
            onChange={(e) => patch({ cortexOpacity: Number(e.target.value) })} />
        </label>
        <label className="mt-1 flex items-start gap-2 text-[12.5px] text-mute">
          <input type="checkbox" className="mt-1" checked={view.showSubcortical}
            onChange={(e) => patch({ showSubcortical: e.target.checked })} />
          Subcortical structures, cerebellum and stem
        </label>
          </>
        )}
      </Menu>
      <Menu title="Cross-section">
        <div className="grid grid-cols-4 gap-1.5">
          {AXES.map((a) => (
            <button key={a ?? 'off'} className="chip !px-1 capitalize" aria-pressed={axis === a} onClick={() => patchClip({ axis: a })}>
              {a ?? 'Off'}
            </button>
          ))}
        </div>
        {axis && !live && <p className="mt-3 text-[12px] text-mute">A ready-made slice through the middle. Moving the slice needs 3D.</p>}
        {axis && live && (
          <div className="mt-3 text-[13px]">
            <label className="block">
              <span className="flex justify-between">
                Plane position <output className="tabular-nums text-accent">{offset?.toFixed(1)}</output>
              </span>
              <input type="range" min={0} max={1} step={0.005} value={view.clip.position} className="w-full" aria-label="Plane position"
                onChange={(e) => patchClip({ position: Number(e.target.value) })} />
              <span className="flex justify-between text-[11px] text-mute">
                <span>{CLIP_ENDS[axis][0]}</span>
                <span>{CLIP_ENDS[axis][1]}</span>
              </span>
            </label>
            <label className="mt-2 flex items-center gap-2 text-[12.5px] text-mute">
              <input type="checkbox" checked={view.clip.flip} onChange={(e) => patchClip({ flip: e.target.checked })} />
              Reverse clipping direction
            </label>
            <label className="mt-2 flex items-center gap-2 text-[12.5px] text-mute">
              <input type="checkbox" checked={view.showOutline} onChange={(e) => patch({ showOutline: e.target.checked })} />
              Show plane outline
            </label>
            <button className="chip mt-2 w-full" onClick={() => look((
              { sagittal: ['right', 'left'], coronal: ['anterior', 'posterior'], axial: ['superior', 'inferior'] } as const
            )[axis][view.clip.flip ? 1 : 0])}>
              Face the cut
            </button>
            <p role="status" className="mt-2 text-[11.5px] leading-relaxed text-mute">
              {section.status === 'loading' && 'Loading MRI and capping surfaces…'}
              {section.status === 'error' && `Surface clipping only. Sections failed to load: ${section.message}`}
              {section.status === 'ready' && 'Cut from closed surfaces; grey values from the source T1 MRI.'}
            </p>
          </div>
        )}
      </Menu>
      <Menu title="Appearance">
        <div className="grid grid-cols-3 gap-1.5">
          {['Anatomical', 'Atlas', ...(live ? ['MRI'] : [])].map((name) => (
            <button key={name} className="chip !px-1" aria-pressed={appearance === name} onClick={() => setAppearance(name)}>
              {name}
            </button>
          ))}
        </div>
      </Menu>
      <Menu title="View">
        <button
          className="chip w-full"
          onClick={() => {
            const { quality, sectionStyle } = view;
            patch({ ...DEFAULT_STATE, quality, sectionStyle });
            set({ structureId: null, func: null });
            look('default');
          }}
        >
          Full brain
        </button>
        {live && (
        <div className="mt-3">
      <Diagnostics
        transparency={view.transparencyMode}
        quality={view.quality}
        onTransparency={(transparencyMode: TransparencyMode) => patch({ transparencyMode })}
        onQuality={(quality: Quality) => patch({ quality })}
      />
        </div>
        )}
      </Menu>
    </div>
  );
}

/** One toolbar button and its shadcn/ui popover: placement, outside clicks, Escape and focus are handled there. */
function Menu({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger className="group flex items-center gap-1 whitespace-nowrap px-1.5 py-1.5 hover:bg-anatomy/10 data-[state=open]:bg-anatomy data-[state=open]:text-ink sm:px-2.5">
        {title}
        <Icon name="chevron" className="size-3.5 transition-transform group-data-[state=open]:rotate-180" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={10}
        collisionPadding={8}
        aria-label={title}
        className="scroll-thin max-h-(--radix-popover-content-available-height) overflow-y-auto"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
