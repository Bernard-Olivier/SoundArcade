import { Waveform, type SoundProfile } from '../../abstractions/sound-profile';

const PEAK_AMPLITUDE = 0.9;
const MAX_FADE_SECONDS = 0.01;
const MAX_FADE_FRACTION_OF_DURATION = 0.25;

/** Generates mono samples from -1 to 1 for a sound profile, faded at both ends to avoid clicks. */
export function synthesize(profile: SoundProfile, sampleRate: number): Float32Array<ArrayBuffer> {
  const sampleCount = Math.floor(profile.durationSeconds * sampleRate);
  const fadeSeconds = Math.min(MAX_FADE_SECONDS, profile.durationSeconds * MAX_FADE_FRACTION_OF_DURATION);
  const fadeSampleCount = Math.max(1, Math.floor(fadeSeconds * sampleRate));

  return Float32Array.from({ length: sampleCount }, (_, index) => {
    const phase = ((index * profile.frequencyHz) / sampleRate) % 1;
    const samplesFromEdge = Math.min(index, sampleCount - 1 - index);
    const envelope = Math.min(samplesFromEdge / fadeSampleCount, 1);
    return computeWaveValue(profile.waveform, phase) * envelope * PEAK_AMPLITUDE;
  });
}

function computeWaveValue(waveform: Waveform, phase: number): number {
  switch (waveform) {
    case Waveform.Sine:
      return Math.sin(2 * Math.PI * phase);
    case Waveform.Square:
      return phase < 0.5 ? 1 : -1;
    case Waveform.Triangle:
      return 4 * Math.abs(phase - 0.5) - 1;
    case Waveform.Sawtooth:
      return 2 * phase - 1;
  }
}
