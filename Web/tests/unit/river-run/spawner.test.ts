import { describe, expect, it } from 'vitest';
import type { Vector3 } from '../../../src/abstractions/vector3';
import { Theme } from '../../../src/domain/theme';
import { Obstacle } from '../../../src/games/river-run/models/obstacle';
import { Pickup } from '../../../src/games/river-run/models/pickup';
import { LaneX } from '../../../src/games/river-run/run-constants';
import { Spawner, type WeightedFactory } from '../../../src/games/river-run/services/spawner';
import { seededRandom } from '../mocks/seeded-random';

const SPAWN_Z = 10;
const SPACING_MIN = 4;
const SPACING_MAX = 8;
const PLAYER_POSITIONS = [0, 50, 100, 150, 200];
const { accent, secondary } = new Theme().colorPalette;
const createObstacle = (position: Vector3) => new Obstacle(position, secondary);
const createPickup = (position: Vector3) => new Pickup(position, accent);

function createSpawner(factories: WeightedFactory<Obstacle | Pickup>[] = [{ create: createObstacle, weight: 1 }]) {
  return new Spawner(factories, SPAWN_Z, SPACING_MIN, SPACING_MAX, seededRandom(1234));
}

function spawnTrack(spawner: Spawner<Obstacle | Pickup>) {
  return PLAYER_POSITIONS.flatMap((playerZ) => spawner.update(playerZ));
}

describe('Spawner', () => {
  it('spawns ahead of the player, then waits until the player advances', () => {
    const spawner = createSpawner();

    const spawned = spawner.update(0);

    expect(spawned.length).toBeGreaterThan(0);
    expect(spawned.every((object) => object.position.z > SPAWN_Z)).toBe(true);
    expect(spawner.update(0)).toEqual([]);
  });

  it('spaces consecutive objects within the configured bounds', () => {
    const positions = spawnTrack(createSpawner()).map((object) => object.position.z);
    const spacings = positions.slice(1).map((z, index) => z - (positions[index] ?? 0));

    expect(spacings.length).toBeGreaterThan(10);
    expect(Math.min(...spacings)).toBeGreaterThanOrEqual(SPACING_MIN);
    expect(Math.max(...spacings)).toBeLessThanOrEqual(SPACING_MAX);
  });

  it('uses every lane and nothing else', () => {
    const lanes = new Set(spawnTrack(createSpawner()).map((object) => object.position.x));

    expect(lanes).toEqual(new Set([LaneX.Left, LaneX.Center, LaneX.Right]));
  });

  it('mixes object types by weight', () => {
    const spawned = spawnTrack(
      createSpawner([
        { create: createObstacle, weight: 0.8 },
        { create: createPickup, weight: 0.2 },
      ]),
    );
    const obstacleCount = spawned.filter((object) => object instanceof Obstacle).length;

    expect(obstacleCount).toBeGreaterThan(spawned.length / 2);
    expect(obstacleCount).toBeLessThan(spawned.length);
  });

  it('restarts the track on reset', () => {
    const spawner = createSpawner();
    spawner.update(100);

    spawner.reset();

    expect(spawner.update(0)[0]?.position.z).toBeLessThanOrEqual(SPAWN_Z + SPACING_MAX);
  });

  it('rejects missing factories and non-positive weights', () => {
    expect(() => createSpawner([])).toThrow(RangeError);
    expect(() => createSpawner([{ create: createObstacle, weight: 0 }])).toThrow(RangeError);
  });
});
