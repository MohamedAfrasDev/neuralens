import { describe, expect, it } from 'vitest';
import { cameraContext, heldAfter, turned } from './camera';

describe('who is aiming the camera', () => {
  const pose = { azimuth: -90, elevation: 0 };
  it('is taken by a chosen view, kept through automatic ones and given back by Reset', () => {
    let held = heldAfter(false, pose);
    expect(held).toBe(false);
    held = heldAfter(held, { ...pose, chosen: true });
    expect(heldAfter(held, pose)).toBe(true);
    expect(heldAfter(held, { ...pose, reset: true })).toBe(false);
  });
  it('is given back on moving to another place, not on a change inside it', () => {
    const at = { module: 'lifestyle', mode: 'understand', scenarioId: 'focus', experimentId: 'memory', lifePage: 'compare', lifeTopic: null, explore: 'function', func: null, structureId: null };
    expect(cameraContext({ ...at })).toBe(cameraContext(at));
    expect(cameraContext({ ...at, lifePage: 'day' })).not.toBe(cameraContext(at));
  });
  it('counts a drag but not a click', () => {
    expect(turned(pose, { azimuth: -90.4, elevation: 0.2 })).toBe(false);
    expect(turned({ azimuth: 179.8, elevation: 0 }, { azimuth: -179.8, elevation: 0 })).toBe(false);
    expect(turned(pose, { azimuth: -70, elevation: 0 })).toBe(true);
  });
});
