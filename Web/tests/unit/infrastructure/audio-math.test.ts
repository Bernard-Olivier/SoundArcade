import { describe, expect, it } from 'vitest';
import { SoundProfile, Waveform } from '../../../src/abstractions/sound-profile';
import { Vector3 } from '../../../src/abstractions/vector3';
import {
  computeAttenuation,
  computeChannelVolumes,
  computePan,
} from '../../../src/infrastructure/audio/spatial-audio-math';
import { synthesize } from '../../../src/infrastructure/audio/wave-synthesizer';

describe('spatial audio math', () => {
  it.each([
    [0, 1],
    [10, 0.5],
    [20, 0.05],
    [50, 0.05],
  ])('attenuates at distance %f to %f', (distance, expected) => {
    expect(computeAttenuation(Vector3.zero, new Vector3(0, 0, distance))).toBeCloseTo(expected);
  });

  it.each([
    ['ahead', 0, 0],
    ['half left', 1, -0.5],
    ['fully left', 5, -1],
    ['half right', -1, 0.5],
    ['fully right', -5, 1],
  ])('pans a source %s', (_, sourceX, expected) => {
    expect(computePan(Vector3.zero, new Vector3(sourceX, 0, 0))).toBeCloseTo(expected);
  });

  it('pans relative to the listener', () => {
    expect(computePan(new Vector3(3, 0, 0), new Vector3(4, 0, 0))).toBeCloseTo(-0.5);
  });

  it.each([
    [0, 0.8, 0.8],
    [-1, 0.8, 0],
    [-0.5, 0.8, 0.4],
    [1, 0, 0.8],
  ])('splits volume 0.8 at pan %f into left %f and right %f', (pan, left, right) => {
    const volumes = computeChannelVolumes(0.8, pan);

    expect(volumes.left).toBeCloseTo(left);
    expect(volumes.right).toBeCloseTo(right);
  });
});

describe('synthesize', () => {
  const SAMPLE_RATE = 44100;

  it.each(Object.values(Waveform))('generates a %s wave that starts and ends silent', (waveform) => {
    const samples = synthesize(new SoundProfile(waveform, 220, 0.2), SAMPLE_RATE);

    expect(samples.length).toBe(8820);
    expect(samples[0]).toBeCloseTo(0);
    expect(samples.at(-1)).toBeCloseTo(0);
    expect(Math.max(...samples)).toBeCloseTo(0.9, 1);
    expect(Math.min(...samples)).toBeCloseTo(-0.9, 1);
  });

  it('repeats at the requested frequency', () => {
    const samples = [...synthesize(new SoundProfile(Waveform.Square, 100, 1), SAMPLE_RATE)];
    const risingEdges = samples.filter((sample, index) => sample > 0 && (samples[index - 1] ?? 0) < 0);

    expect(risingEdges.length).toBe(99);
  });
});
