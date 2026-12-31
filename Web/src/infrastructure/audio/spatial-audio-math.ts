import { clamp } from '../../abstractions/clamp';
import { Vector3 } from '../../abstractions/vector3';

/** Distance at which attenuation reaches its floor. */
export const MAXIMUM_HEAR_DISTANCE = 20;

/** Attenuation never falls below this, so distant sources stay faintly audible. */
export const MINIMUM_ATTENUATION = 0.05;

/** Sideways distance at which a source is heard in one ear only. */
export const PAN_WIDTH = 2;

/** Volume for each ear. */
export interface ChannelVolumes {
  readonly left: number;
  readonly right: number;
}

/** Returns how much of a source's volume reaches the listener, falling linearly with distance. */
export function computeAttenuation(listener: Vector3, source: Vector3): number {
  return clamp(1 - Vector3.distance(listener, source) / MAXIMUM_HEAR_DISTANCE, MINIMUM_ATTENUATION, 1);
}

/** Returns stereo pan from -1 (left) to 1 (right). Greater X is on the listener's left. */
export function computePan(listener: Vector3, source: Vector3): number {
  return clamp((listener.x - source.x) / PAN_WIDTH, -1, 1);
}

/** Splits a volume between the ears for a pan from -1 (left) to 1 (right). */
export function computeChannelVolumes(volume: number, pan: number): ChannelVolumes {
  return { left: Math.min(1 - pan, 1) * volume, right: Math.min(1 + pan, 1) * volume };
}
