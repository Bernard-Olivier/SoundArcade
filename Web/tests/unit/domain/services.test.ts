import { describe, expect, it } from 'vitest';
import { Vector3 } from '../../../src/abstractions/vector3';
import { isWithinBuffer } from '../../../src/domain/services/proximity-collision';
import { wrapIndex } from '../../../src/domain/services/wrap-index';

describe('isWithinBuffer', () => {
  it.each([
    [0.6, true],
    [1, true],
    [1.01, false],
  ])('with a buffer of one at distance %f returns %s', (distance, expected) => {
    expect(isWithinBuffer(Vector3.zero, new Vector3(distance, 0, 0), 1)).toBe(expected);
  });

  it('measures distance in all three dimensions', () => {
    expect(isWithinBuffer(Vector3.zero, new Vector3(2, 3, 6), 7)).toBe(true);
    expect(isWithinBuffer(Vector3.zero, new Vector3(2, 3, 6), 6.9)).toBe(false);
  });

  it('rejects a negative buffer', () => {
    expect(() => isWithinBuffer(Vector3.zero, Vector3.zero, -0.1)).toThrow(RangeError);
  });
});

describe('wrapIndex', () => {
  it.each([
    [0, 0],
    [2, 2],
    [3, 0],
    [-1, 2],
    [-4, 2],
  ])('wraps %i to %i in a list of three', (index, expected) => {
    expect(wrapIndex(index, 3)).toBe(expected);
  });
});
