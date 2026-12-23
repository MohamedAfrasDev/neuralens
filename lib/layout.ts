/** Where the brain and its labels may go: the part of the window that no panel covers. */

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type Dock = 'left' | 'right' | 'bottom';

export function freeArea(width: number, height: number, header: number, panels: readonly { dock: Dock; box: Box }[], gap = 8): Box {
  const area = { left: 0, top: header, right: width, bottom: height };
  for (const { dock, box } of panels) {
    // A hidden or unstyled wrapper takes no room.
    if (box.right - box.left <= 0 || box.bottom - box.top <= 0) continue;
    if (dock === 'left') area.left = Math.max(area.left, box.right + gap);
    else if (dock === 'right') area.right = Math.min(area.right, box.left - gap);
    else area.bottom = Math.min(area.bottom, box.top - gap);
  }
  return area;
}

/**
 * Camera shift (fractions of the canvas) and zoom that put the model in `area`. At zoom 1 the camera
 * fits the model's bounding sphere to the canvas's shorter side, so that side sets the scale.
 */
export function framing(area: Box, width: number, height: number) {
  const w = Math.max(1, area.right - area.left);
  const h = Math.max(1, area.bottom - area.top);
  return {
    x: (area.left + area.right) / 2 / width - 0.5,
    y: (area.top + area.bottom) / 2 / height - 0.5,
    zoom: Math.min(1.1, (w * 1.02) / Math.min(width, height), (h * 1.1) / Math.min(width, height)),
  };
}

export interface Placed {
  x: number;
  y: number;
  /** Offset of the label from its point on the anatomy. */
  dx: number;
  dy: number;
}

/**
 * Puts each label beside its point, inside `area` and clear of labels already placed. Points are given
 * most important first; one that cannot be placed is left out (null).
 */
export function placeLabels(points: readonly ({ x: number; y: number; width: number } | null)[], area: Box): (Placed | null)[] {
  const taken: Box[] = [];
  const reach = 28;
  const half = 13;
  return points.map((p) => {
    if (!p || p.x < area.left || p.x > area.right || p.y < area.top || p.y > area.bottom) return null;
    for (const dy of [0, -30, 30, -60, 60, -90, 90]) {
      for (const side of [1, -1]) {
        const left = side > 0 ? p.x + reach : p.x - reach - p.width;
        const box = { left, right: left + p.width, top: p.y + dy - half, bottom: p.y + dy + half };
        if (box.left < area.left || box.right > area.right || box.top < area.top || box.bottom > area.bottom) continue;
        if (taken.some((t) => box.left < t.right && box.right > t.left && box.top < t.bottom && box.bottom > t.top)) continue;
        taken.push(box);
        return { x: p.x, y: p.y, dx: side * reach, dy };
      }
    }
    return null;
  });
}
