/**
 * The landing story as data: where the brain sits and how it looks in each chapter. Positions in
 * between are interpolated from the scroll, so scrolling back restores exactly what was there.
 */
import { DEFAULT_STATE, type ViewState } from '@/engine/state';
import { functionById, functionIds, type FunctionId } from './functions';
import { framing, type Box } from './layout';
import { idsOf } from './anatomy';

export const CHAPTERS = ['hero', 'habit', 'parts', 'inside', 'choose', 'lab'] as const;
export type Chapter = (typeof CHAPTERS)[number];

/** Written by the scroll controller, read by the stage each tick. Not React state: it changes per frame. */
export const story = { s: 0, px: 0, py: 0 };

/**
 * Chapter position (0 to 5) for a scroll offset. Each anchor is a chapter's resting place; `hold`
 * pixels either side of it stay still, so there is time to read before the brain moves on.
 */
export function chapterAt(y: number, anchors: readonly number[], hold: number): number {
  for (let i = 0; i < anchors.length - 1; i++) {
    const from = anchors[i] + (i === 0 ? 0 : hold);
    const to = anchors[i + 1] - (i + 2 === anchors.length ? 0 : hold);
    if (y <= from) return i;
    if (y < to) return i + (y - from) / (to - from);
  }
  return anchors.length - 1;
}

export interface Pose {
  azimuth: number;
  elevation: number;
}

/** No full turns: each move is the shortest one that shows the next thing. */
export function chapterPose(index: number, explorer: Pose, fn: FunctionId | null): Pose {
  switch (CHAPTERS[index]) {
    case 'hero':
      return { azimuth: -90, elevation: 8 };
    case 'habit':
      return { azimuth: -92, elevation: 6 };
    case 'parts':
      return fn ? functionById(fn).view : { azimuth: -60, elevation: 16 };
    case 'inside':
      // The right side of a brain cut down the middle.
      return { azimuth: 90, elevation: 4 };
    case 'choose':
      return { azimuth: 128, elevation: 16 };
    default:
      return explorer;
  }
}

/** The part of the window the brain has to itself in a chapter. Text sits in the rest. */
export function chapterFraming(index: number, width: number, height: number) {
  const narrow = width < 1024;
  const box = (left: number, top: number, right: number, bottom: number): Box => ({
    left: left * width,
    top: Math.max(64, top * height),
    right: right * width,
    bottom: bottom * height,
  });
  switch (CHAPTERS[index]) {
    case 'hero':
      return { x: 0, y: narrow ? -0.16 : -0.14, zoom: width < height ? 1 : 0.82 };
    case 'habit':
      return framing(narrow ? box(0, 0, 1, 0.46) : box(0.44, 0.08, 1, 0.94), width, height);
    case 'parts':
      return framing(narrow ? box(0, 0, 1, 0.42) : box(0.28, 0.08, 0.7, 0.94), width, height);
    case 'inside':
      return framing(narrow ? box(0, 0, 1, 0.48) : box(0.02, 0.08, 0.58, 0.94), width, height);
    default:
      return framing(narrow ? box(0, 0, 1, 0.42) : box(0.1, 0.05, 0.9, 0.62), width, height);
  }
}

/** Where the cut ends up: just past the midline, so midline structures stay whole. */
export const CUT = 0.52;

/**
 * How far the plane has come in, from untouched (1) to CUT, for a chapter position. Stepped, so the
 * cut face is rebuilt a couple of dozen times over the whole sweep and not on every frame.
 */
export function cutPosition(s: number): number | null {
  const into = 1 - Math.min(1, Math.abs(s - CHAPTERS.indexOf('inside')) / 0.5);
  if (into <= 0) return null;
  return Math.round((1 - (1 - CUT) * Math.min(1, into * 1.6)) * 50) / 50;
}

export const HABIT_GROUPS = [
  { tag: 'Noticing', role: 'A buzz can pull your attention before you choose.', ids: idsOf('insula') },
  { tag: 'Rewards', role: 'You learn what is worth checking again.', ids: idsOf('ventral-striatum') },
  { tag: 'Choosing', role: 'Planning areas help you hold on to your goal.', ids: ['dk_lh_rostralmiddlefrontal', 'dk_rh_rostralmiddlefrontal'] },
];

/** The brain's appearance in a chapter. The lab has its own state and ignores this. */
export function chapterView(index: number, fn: FunctionId | null): ViewState {
  const base: ViewState = { ...DEFAULT_STATE, shadeInside: false };
  if (CHAPTERS[index] === 'habit') {
    return {
      ...base,
      cortexOpacity: 0.16,
      highlightIds: [...HABIT_GROUPS[1].ids, ...HABIT_GROUPS[0].ids],
      supportIds: HABIT_GROUPS[2].ids,
    };
  }
  if (CHAPTERS[index] === 'parts') {
    if (!fn) return { ...base, surfaceStyle: 'atlas' };
    const chosen = functionById(fn);
    return { ...base, cortexOpacity: chosen.ghost ? 0.16 : 1, highlightIds: functionIds(chosen) };
  }
  if (CHAPTERS[index] === 'inside') return { ...base, shadeInside: true };
  return base;
}
