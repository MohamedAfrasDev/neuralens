'use client';

/**
 * The illustrated brain, for devices where the 3D one cannot run. It takes the same view state the 3D
 * engine takes and shows the closest pre-rendered view of the same model with the same regions marked.
 */
import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import gsap from 'gsap';
import { baseColor } from '@/engine/section';
import { describeRegion } from '@/engine/regions';
import { DEFAULT_STATE, type ViewState } from '@/engine/state';
import { placeLabels } from '@/lib/layout';
import { VISIBLE_PIXELS, betterPose, chooseView, markedIds, pixelsOf, tint, unseenNames, type Rgb, type StaticManifest, type StaticPose } from '@/lib/static-views';
import { REASON_TEXT } from '@/lib/visual-support';
import { useLab, type SideMarks } from '@/lib/store';

const PATH = '/assets/views/';
/** The colours the 3D engine uses, so both versions read the same way. */
const SELECTED: Rgb = [181, 59, 27];
const SUPPORT: Rgb = [227, 154, 60];
const SIDE: Record<'a' | 'b', Rgb> = { a: SELECTED, b: [15, 127, 140] };
const PICKED: Rgb = [116, 68, 196];

export interface Shot {
  x: number;
  y: number;
  zoom: number;
  pose: StaticPose;
}

interface Pixels {
  picture: ImageData;
  map: ImageData | null;
}

/** Decoded views, newest last. Each is a few megabytes, so only a handful are kept. */
const cache = new Map<string, Promise<Pixels>>();

async function pixels(url: string, size: number): Promise<ImageData> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  image.close();
  return context.getImageData(0, 0, size, size);
}

function load(manifest: StaticManifest, name: string): Promise<Pixels> {
  let found = cache.get(name);
  if (!found) {
    found = Promise.all([
      pixels(`${PATH}${name}.webp`, manifest.size),
      manifest.views[name].regions ? pixels(`${PATH}${name}.ids.png`, manifest.size) : null,
    ]).then(([picture, map]) => ({ picture, map }));
    found.catch(() => cache.delete(name));
  }
  cache.delete(name);
  cache.set(name, found);
  for (const old of cache.keys()) {
    if (cache.size <= 6) break;
    cache.delete(old);
  }
  return found;
}

/** The atlas colour of a parcel, converted from the engine's linear values to what a canvas draws. */
function atlasColour(id: string, parcels: string[]): Rgb {
  const hex = baseColor(id, parcels);
  const channel = (v: number) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
  return [channel(((hex >> 16) & 255) / 255), channel(((hex >> 8) & 255) / 255), channel((hex & 255) / 255)];
}

function coloursFor(manifest: StaticManifest, state: ViewState): (Rgb | undefined)[] {
  const parcels = manifest.ids.filter((id) => id.startsWith('dk_'));
  return [
    undefined,
    ...manifest.ids.map((id) => {
      if (state.highlightIds.includes(id) || state.selectedId === id || state.isolatedIds?.includes(id)) return SELECTED;
      if (state.supportIds.includes(id)) return SUPPORT;
      return state.surfaceStyle === 'atlas' && id.startsWith('dk_') ? atlasColour(id, parcels) : undefined;
    }),
  ];
}

async function draw(canvas: HTMLCanvasElement, manifest: StaticManifest, name: string, colours: (Rgb | undefined)[], token: { current: number }) {
  const mine = ++token.current;
  const { picture, map } = await load(manifest, name);
  if (mine !== token.current) return;
  const context = canvas.getContext('2d')!;
  if (canvas.width !== manifest.size) canvas.width = canvas.height = manifest.size;
  if (!map || !colours.some(Boolean)) return context.putImageData(picture, 0, 0);
  const out = context.createImageData(manifest.size, manifest.size);
  tint(picture.data, map.data, colours, out.data);
  context.putImageData(out, 0, 0);
}

const nameOf = (id: string) => describeRegion(id).name;

/** The region under a pointer on a canvas that shows a whole square view, letterboxed. */
async function regionAt(manifest: StaticManifest, name: string, canvas: HTMLCanvasElement, clientX: number, clientY: number): Promise<string | null> {
  const box = canvas.getBoundingClientRect();
  const side = Math.min(box.width, box.height);
  const x = Math.floor(((clientX - box.left - (box.width - side) / 2) / side) * manifest.size);
  const y = Math.floor(((clientY - box.top - (box.height - side) / 2) / side) * manifest.size);
  if (x < 0 || y < 0 || x >= manifest.size || y >= manifest.size) return null;
  const { map } = await load(manifest, name);
  const n = map?.data[(y * manifest.size + x) * 4] ?? 0;
  return manifest.ids[n - 1] ?? null;
}

/** One side of a comparison, drawn into the slot the comparison view provides. */
function Side({ manifest, view, marks, color, selectedId, label }: { manifest: StaticManifest; view: string; marks: SideMarks['a']; color: Rgb; selectedId: string | null; label: string }) {
  const shownView = manifest.views[view];
  const unseen = shownView.regions ? unseenNames(manifest, shownView, [...marks.primary, ...marks.supporting], nameOf) : [];
  const canvas = useRef<HTMLCanvasElement>(null);
  const token = useRef(0);
  useEffect(() => {
    const colours: (Rgb | undefined)[] = [
      undefined,
      ...manifest.ids.map((id) => (id === selectedId ? PICKED : marks.primary.includes(id) ? color : marks.supporting.includes(id) ? SUPPORT : undefined)),
    ];
    void draw(canvas.current!, manifest, view, colours, token).catch(() => {});
  }, [manifest, view, marks, color, selectedId]);
  return (
    <>
      <canvas ref={canvas} role="img" aria-label={label} data-view={view} className="absolute inset-0 h-full w-full object-contain" />
      {unseen.length > 0 && <p className="absolute inset-x-1 bottom-1 text-center text-[11.5px] leading-tight text-mute">Not visible here: {unseen.slice(0, 3).join(', ').toLowerCase()}. Press Turn.</p>}
    </>
  );
}

export function StaticBrain({
  state,
  shot,
  callouts,
  labels,
  area,
  comparing,
  slots,
  marks,
  onSelect,
}: {
  state: ViewState;
  shot: RefObject<Shot>;
  callouts: { name: string; ids: string[] }[];
  labels: RefObject<Map<string, HTMLDivElement>>;
  area: RefObject<{ left: number; top: number; right: number; bottom: number }>;
  comparing: boolean;
  slots: Partial<Record<'a' | 'b', HTMLElement>>;
  marks: SideMarks;
  onSelect: (id: string | null) => void;
}) {
  const reason = useLab((s) => s.visualReason);
  const lab = useLab((s) => s.lab);
  const inspectId = useLab((s) => s.inspectId);
  const [manifest, setManifest] = useState<StaticManifest | null>(null);
  const [shown, setShown] = useState('default');
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null);
  const [why, setWhy] = useState(false);
  const [told, setTold] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const token = useRef(0);
  const latest = useRef({ state, callouts, comparing, marks });
  // One view for both routines, so the two can be compared fairly. It faces where the camera faces.
  const [both, setBoth] = useState('left');

  const failed = () => useLab.getState().set({ visual: 'text', visualReason: 'pictures' });

  useEffect(() => {
    const abort = new AbortController();
    fetch(`${PATH}views.json`, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setManifest)
      .catch(() => {
        if (!abort.signal.aborted) failed();
      });
    return () => abort.abort();
  }, []);

  useEffect(() => {
    latest.current = { state, callouts, comparing, marks };
  });

  // One ticker follows the framing and the story's camera, and repaints only when the picture changes.
  useEffect(() => {
    if (!manifest) return;
    let painted = '';
    const tick = () => {
      const element = box.current;
      if (!element || !canvas.current) return;
      const { state, callouts, comparing, marks } = latest.current;
      const { x, y, zoom, pose } = shot.current;
      if (comparing) {
        const union = { ...DEFAULT_STATE, highlightIds: [...marks.a.primary, ...marks.b.primary], supportIds: [...marks.a.supporting, ...marks.b.supporting] };
        // The direction wins over showing more, or each new activity would swing the brain round.
        setBoth(chooseView(manifest, union, { ...pose, chosen: true }));
      }
      const name = chooseView(manifest, state, pose);
      const key = `${name}|${state.surfaceStyle}|${markedIds(state).join()}|${state.supportIds.length}|${state.selectedId}`;
      if (key !== painted) {
        painted = key;
        setShown(name);
        void draw(canvas.current, manifest, name, coloursFor(manifest, state), token).catch(failed);
      }
      const { clientWidth: width, clientHeight: height } = element;
      const side = (Math.min(width, height) * zoom) / (pose.range ?? 1);
      const left = width * (0.5 + x) - side / 2;
      const top = height * (0.5 + y) - side / 2;
      Object.assign(canvas.current.style, { left: `${left}px`, top: `${top}px`, width: `${side}px`, height: `${side}px` });
      if (caption.current) {
        // Under the picture where there is room. On the landing page and on small screens the space below
        // holds words and controls, so it goes under the header.
        const { lab, module } = useLab.getState();
        const above = !lab || width < 1024;
        caption.current.style.left = `${above ? width / 2 : left + side / 2}px`;
        caption.current.style.top = `${above ? (lab && module === 'explorer' ? 104 : 60) : Math.min(top + side * 0.86, height - caption.current.offsetHeight - 8)}px`;
      }

      const view = manifest.views[name];
      const entries = callouts.flatMap(({ name: label, ids }) => {
        const node = labels.current.get(label);
        if (!node) return [];
        const best = [...ids].sort((a, b) => pixelsOf(manifest, view, b) - pixelsOf(manifest, view, a))[0];
        const found = view.regions?.[manifest.ids.indexOf(best) + 1];
        const text = node.children[2] as HTMLElement;
        return [{ node, point: found && found[0] >= VISIBLE_PIXELS ? { x: left + found[1] * side, y: top + found[2] * side, width: text.offsetWidth } : null }];
      });
      const spots = placeLabels(entries.map((e) => e.point), area.current);
      entries.forEach(({ node }, i) => {
        const spot = spots[i];
        node.style.opacity = spot ? '1' : '0';
        if (!spot) return;
        const [, leader, text] = node.children as unknown as HTMLElement[];
        node.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
        leader.style.width = `${Math.hypot(spot.dx, spot.dy)}px`;
        leader.style.rotate = `${Math.atan2(spot.dy, spot.dx)}rad`;
        text.style.translate = `${spot.dx > 0 ? 0 : spot.dx * 2 - text.offsetWidth}px ${spot.dy}px`;
      });
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, [manifest, shot, labels, area]);

  const view = manifest?.views[shown];
  const unseen = manifest && view?.regions ? unseenNames(manifest, view, markedIds(state), nameOf) : [];
  const turn = manifest && unseen.length ? betterPose(manifest, state, shown) : null;
  const names = callouts.map((c) => c.name).join(', ');

  return (
    <>
      <div ref={box} className="fixed inset-0 z-0 overflow-hidden">
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Illustration of a human brain${view?.kind === 'section' ? ', cut in half' : ''}.${names ? ` Marked: ${names}.` : ''}`}
          className={`absolute ${comparing ? 'invisible' : ''}`}
          onClick={(e) => manifest && void regionAt(manifest, shown, e.currentTarget, e.clientX, e.clientY).then(onSelect)}
          onPointerMove={(e) => {
            if (!manifest || e.pointerType !== 'mouse') return;
            const { clientX, clientY } = e;
            void regionAt(manifest, shown, e.currentTarget, clientX, clientY).then((id) => setHover(id ? { id, x: clientX, y: clientY } : null));
          }}
          onPointerLeave={() => setHover(null)}
        />
        {!comparing && (
          <div ref={caption} className={`absolute w-max max-w-[min(92vw,30rem)] -translate-x-1/2 text-center text-[12px] text-anatomy/80 ${lab ? '' : 'pointer-events-auto'}`}>
            {unseen.length > 0 && (
              <p className="glass mb-1 px-3 py-1">
                Not visible from this side: {unseen.slice(0, 4).join(', ').toLowerCase()}.
                {!turn && ' No ready-made picture can show these here; they lie deep or inside a fold.'}
                {turn && (
                  <button className="pointer-events-auto ml-1 min-h-8 px-2 underline" onClick={() => window.dispatchEvent(new CustomEvent('brain:look', { detail: { ...turn, chosen: true } }))}>
                    Turn to show more
                  </button>
                )}
              </p>
            )}
            {view?.kind === 'section' && markedIds(state).length > 0 && <p className="glass mb-1 px-3 py-1">The chosen parts are not marked on this ready-made slice. Turn the cross-section off to see them.</p>}
            {told && (
              <div className="glass px-3 py-1">
                <p role="status" className="inline">You’re viewing the illustrated version.</p>
                {why && reason && <p className="mt-1">{REASON_TEXT[reason]} Lessons, experiments, plans and records work as usual; rotating, zooming and moving a slice need 3D.</p>}
                <span className="whitespace-nowrap">
                  <button className="min-h-8 px-2 underline" aria-expanded={why} onClick={() => setWhy(!why)}>
                    Why?
                  </button>
                  {reason !== 'chosen' && reason !== 'unsupported' && (
                    <button className="min-h-8 px-2 underline" onClick={() => useLab.getState().set({ attempt: useLab.getState().attempt + 1 })}>
                      Try 3D again
                    </button>
                  )}
                  <button className="min-h-8 px-2 underline" onClick={() => setTold(false)}>
                    Close
                  </button>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      {hover && !comparing && (
        <div className="glass pointer-events-none fixed z-40 whitespace-nowrap px-2.5 py-1 text-xs" style={{ left: Math.min(hover.x + 14, window.innerWidth - 180), top: Math.min(hover.y + 14, window.innerHeight - 40) }}>
          {nameOf(hover.id)}
        </div>
      )}
      {comparing &&
        manifest &&
        (['a', 'b'] as const).map((side) =>
          slots[side]
            ? createPortal(<Side manifest={manifest} view={both} marks={marks[side]} color={SIDE[side]} selectedId={inspectId} label={`Illustration for routine ${side.toUpperCase()}`} />, slots[side], side)
            : null,
        )}
    </>
  );
}
