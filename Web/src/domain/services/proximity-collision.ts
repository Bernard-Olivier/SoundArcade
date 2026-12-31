import { Vector3 } from '../../abstractions/vector3';

/** Returns true when two positions are no further apart than the buffer distance. */
export function isWithinBuffer(first: Vector3, second: Vector3, buffer: number): boolean {
  if (buffer < 0) {
    throw new RangeError('Buffer must not be negative.');
  }

  return Vector3.distance(first, second) <= buffer;
}
