/**
 * Which picture of the brain this device gets: the interactive 3D model, pre-rendered illustrations of the
 * same model, or words only. Decided once per attempt, so an unsupported device is never asked twice.
 */
export type VisualMode = '3d' | 'static' | 'text';
export type VisualReason = 'unsupported' | 'failed' | 'lost' | 'pictures' | 'chosen' | null;

/** After this many lost graphics contexts the illustrations stay, rather than flickering back and forth. */
export const MAX_CONTEXT_LOSSES = 2;

/** `?visual=static` or `?visual=text`, for slow devices, printing and testing. */
export function requestedMode(search: string): 'static' | 'text' | null {
  const value = new URLSearchParams(search).get('visual');
  return value === 'static' || value === 'text' ? value : null;
}

/** Three.js needs WebGL 2. The probe's context is released at once so it never counts against the page. */
export function probeWebGL(create: () => Pick<HTMLCanvasElement, 'getContext'> = () => document.createElement('canvas')): boolean {
  try {
    const context = create().getContext('webgl2');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/** Shown only when someone asks why. Never the raw renderer message. */
export const REASON_TEXT: Record<Exclude<VisualReason, null>, string> = {
  unsupported: 'This browser or device does not offer the 3D graphics (WebGL 2) the rotating model needs.',
  failed: 'The 3D model could not be started here, for example because it did not download or graphics memory ran out.',
  lost: 'The device took back the graphics memory the 3D model was using.',
  pictures: 'The pictures of the brain could not be downloaded, so everything is given in words.',
  chosen: 'The page address asks for this version.',
};
