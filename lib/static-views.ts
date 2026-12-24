/** Choosing and colouring the pre-rendered views made by tools/render-fallback.mjs. No DOM, so it can be tested. */
import { isHidden, type ViewState } from '@/engine/state';

export interface StaticPose {
  azimuth: number;
  elevation: number;
  range?: number;
  /** The person asked for this direction, so it wins over showing more of what is marked. */
  chosen?: boolean;
}

export interface StaticView {
  kind: 'surface' | 'internal' | 'medial' | 'section';
  pose: { azimuth: number; elevation: number };
  /** Region number (position in `ids`, from 1) → pixels showing it, and their centre as fractions. */
  regions?: Record<string, [number, number, number]>;
}

export interface StaticManifest {
  size: number;
  ids: string[];
  views: Record<string, StaticView>;
}

/** Fewer pixels than this is too little to notice. */
export const VISIBLE_PIXELS = 60;

export const pixelsOf = (manifest: StaticManifest, view: StaticView, id: string): number =>
  view.regions?.[manifest.ids.indexOf(id) + 1]?.[0] ?? 0;

/** Marked parts this view cannot show, by name. Left and right are one thing to a reader, so either will do. */
export function unseenNames(manifest: StaticManifest, view: StaticView, marked: string[], name: (id: string) => string): string[] {
  const plain = (id: string) => name(id).replace(/^(Left|Right) /, '');
  const seen = new Set(marked.filter((id) => pixelsOf(manifest, view, id) >= VISIBLE_PIXELS).map(plain));
  return [...new Set(marked.map(plain))].filter((n) => !seen.has(n));
}

export function markedIds(state: ViewState): string[] {
  return [...new Set([...state.highlightIds, ...state.supportIds, ...(state.isolatedIds ?? []), ...(state.selectedId ? [state.selectedId] : [])])];
}

function closeness(a: { azimuth: number; elevation: number }, b: { azimuth: number; elevation: number }): number {
  const unit = ({ azimuth, elevation }: typeof a) => {
    const [y, x] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180];
    return [Math.sin(y) * Math.cos(x), Math.sin(x), Math.cos(y) * Math.cos(x)];
  };
  const [p, q] = [unit(a), unit(b)];
  return (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + 1) / 2;
}

/**
 * The picture that suits the moment: a cut when a cut is asked for; a see-through or one-hemisphere view
 * when something marked lies under the surface; and among those, the one facing the right way that shows it.
 */
export function chooseView(manifest: StaticManifest, state: ViewState, pose: StaticPose): string {
  if (state.clip.axis) return `section-${state.clip.axis}`;
  const marked = markedIds(state);
  // Ghosting that hides nothing marked (to show a relationship) would only wash out what is marked.
  const through = marked.length ? marked.some(isHidden) : state.cortexOpacity < 0.5;
  const coverage = (view: StaticView) =>
    marked.length ? marked.reduce((sum, id) => sum + Math.min(1, pixelsOf(manifest, view, id) / 1200), 0) / marked.length : 0;
  let best = 'default';
  let top = -Infinity;
  for (const [name, view] of Object.entries(manifest.views)) {
    if (through ? view.kind !== 'internal' && view.kind !== 'medial' : view.kind !== 'surface') continue;
    // Taking a hemisphere away is only worth it when it shows more.
    const medial = view.kind === 'medial' ? 0.2 : 0;
    const score = pose.chosen
      ? closeness(pose, view.pose) * 20 + coverage(view) - medial
      : closeness(pose, view.pose) + coverage(view) * 1.5 - medial;
    if (score > top) [best, top] = [name, score];
  }
  return best;
}

/** A direction that brings into view something marked and hidden in the shown picture, or null if none does. */
export function betterPose(manifest: StaticManifest, state: ViewState, shown: string): StaticView['pose'] | null {
  const sees = (name: string, id: string) => pixelsOf(manifest, manifest.views[name], id) >= VISIBLE_PIXELS;
  const hidden = markedIds(state).filter((id) => !sees(shown, id));
  let best: StaticView['pose'] | null = null;
  let most = 0;
  for (const view of Object.values(manifest.views)) {
    // Ask the chooser, so the button can only offer a view it would really draw.
    const name = chooseView(manifest, state, { ...view.pose, chosen: true });
    const gain = hidden.filter((id) => sees(name, id)).length;
    if (gain > most) [best, most] = [view.pose, gain];
  }
  return best;
}

export type Rgb = readonly [number, number, number];

/**
 * Paints marked regions over a picture, keeping its light and shade so folds stay readable.
 * `map` is the RGBA of the region map, whose red channel is the region number.
 */
export function tint(picture: Uint8ClampedArray, map: Uint8ClampedArray, colours: (Rgb | undefined)[], out: Uint8ClampedArray): void {
  for (let i = 0; i < picture.length; i += 4) {
    const colour = picture[i + 3] ? colours[map[i]] : undefined;
    if (!colour) {
      out[i] = picture[i];
      out[i + 1] = picture[i + 1];
      out[i + 2] = picture[i + 2];
      out[i + 3] = picture[i + 3];
      continue;
    }
    // See-through pixels keep a dark colour at low strength, so they are judged as they look on the page.
    const alpha = picture[i + 3] / 255;
    const shade = ((0.299 * picture[i] + 0.587 * picture[i + 1] + 0.114 * picture[i + 2]) * alpha + 220 * (1 - alpha)) / 200;
    out[i] = colour[0] * shade;
    out[i + 1] = colour[1] * shade;
    out[i + 2] = colour[2] * shade;
    out[i + 3] = Math.max(picture[i + 3], 235);
  }
}
