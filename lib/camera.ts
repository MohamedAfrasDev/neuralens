/**
 * Who is aiming the camera. A module frames each moment by itself until the person turns the brain (a view
 * button, Turn, or a drag). Their view then stays, on both comparison brains, until they press Reset or
 * move somewhere else in the app.
 */
import type { Pose } from '@/engine/BrainEngine';

export type LookRequest = Pose & {
  /** The person asked for this direction. */
  chosen?: boolean;
  /** The person asked to have the view back the way the lesson sets it. */
  reset?: boolean;
};

/** Whether the person holds the camera after this request; an automatic request changes nothing. */
export const heldAfter = (held: boolean, request: LookRequest): boolean => (request.reset ? false : request.chosen ? true : held);

/** The place in the app a chosen view belongs to. A change of any of these hands the camera back. */
export const cameraContext = (s: {
  module: string; mode: string; scenarioId: string; experimentId: string; lifePage: string; lifeTopic: string | null;
  explore: string; func: string | null; structureId: string | null;
}) => [s.module, s.mode, s.scenarioId, s.experimentId, s.lifePage, s.lifeTopic, s.explore, s.func, s.structureId].join('|');

export const TURNS = [['left side', 'left'], ['front', 'anterior'], ['right side', 'right'], ['back', 'posterior'], ['top', 'superior']] as const;

/** A drag of less than a degree is a click, not a turn. */
export const turned = (from: Pose, to: Pose): boolean => Math.abs(((to.azimuth - from.azimuth + 540) % 360) - 180) > 1 || Math.abs(to.elevation - from.elevation) > 1;
