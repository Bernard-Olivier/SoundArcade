import type { RandomSource } from '../../../src/games/river-run/services/spawner';

/** Creates a repeatable random source (mulberry32). */
export function seededRandom(seed: number): RandomSource {
  let state = seed;

  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}
