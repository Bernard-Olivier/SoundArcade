import { Vector3 } from '../../../abstractions/vector3';
import type { GameObject } from '../models/game-object';
import { GROUND_Y, LaneX } from '../run-constants';

const LANES = [LaneX.Left, LaneX.Center, LaneX.Right] as const;

/** Returns a pseudo-random number from 0 (inclusive) to 1 (exclusive), like Math.random. */
export type RandomSource = () => number;

/** Factory for one kind of object and how often it is chosen relative to the others. */
export interface WeightedFactory<T extends GameObject> {
  readonly create: (position: Vector3) => T;
  readonly weight: number;
}

/** Keeps the track ahead of the player populated with randomly placed objects. */
export class Spawner<T extends GameObject> {
  private readonly totalWeight: number;
  private nextSpawnZ: number;

  /**
   * @param factories Object kinds to choose from.
   * @param spawnZ How far ahead of the player the track is kept populated.
   * @param spawnDistanceMin Smallest gap between consecutive objects.
   * @param spawnDistanceMax Largest gap between consecutive objects.
   */
  public constructor(
    private readonly factories: readonly WeightedFactory<T>[],
    private readonly spawnZ: number,
    private readonly spawnDistanceMin: number,
    private readonly spawnDistanceMax: number,
    private readonly random: RandomSource = Math.random,
  ) {
    if (factories.length === 0) {
      throw new RangeError('At least one factory is required.');
    }

    if (factories.some((factory) => factory.weight <= 0)) {
      throw new RangeError('Factory weights must be positive.');
    }

    this.totalWeight = factories.reduce((sum, factory) => sum + factory.weight, 0);
    this.nextSpawnZ = spawnZ;
  }

  /** Returns the objects needed to keep the track populated for the player's position. */
  public update(playerZ: number): readonly T[] {
    const spawned: T[] = [];

    while (this.nextSpawnZ - playerZ <= this.spawnZ) {
      const laneX = LANES[Math.floor(this.random() * LANES.length)] ?? LaneX.Right;
      this.nextSpawnZ += this.spawnDistanceMin + this.random() * (this.spawnDistanceMax - this.spawnDistanceMin);
      spawned.push(this.pickFactory().create(new Vector3(laneX, GROUND_Y, this.nextSpawnZ)));
    }

    return spawned;
  }

  /** Restarts the track from its beginning. */
  public reset(): void {
    this.nextSpawnZ = this.spawnZ;
  }

  private pickFactory(): WeightedFactory<T> {
    let roll = this.random() * this.totalWeight;

    for (const factory of this.factories) {
      if (roll < factory.weight) {
        return factory;
      }

      roll -= factory.weight;
    }

    // Rounding can leave a sliver of the roll unclaimed; it belongs to the last factory.
    const [lastFactory] = this.factories.slice(-1);

    if (lastFactory === undefined) {
      throw new RangeError('At least one factory is required.');
    }

    return lastFactory;
  }
}
