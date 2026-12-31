/**
 * Immutable 3D world position or extent.
 * Players face +Z with +Y up, which puts +X on their LEFT and -X on their right.
 */
export class Vector3 {
  public static readonly zero: Vector3 = new Vector3(0, 0, 0);

  public constructor(
    public readonly x: number,
    public readonly y: number,
    public readonly z: number,
  ) {}

  /** Returns the straight-line distance between two positions. */
  public static distance(first: Vector3, second: Vector3): number {
    return Math.hypot(first.x - second.x, first.y - second.y, first.z - second.z);
  }
}
