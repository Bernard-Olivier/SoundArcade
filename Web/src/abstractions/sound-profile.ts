/** Waveform shapes available for generated sounds. */
export enum Waveform {
  Sine = 'sine',
  Square = 'square',
  Triangle = 'triangle',
  Sawtooth = 'sawtooth',
}

/** Describes a procedurally generated sound. */
export class SoundProfile {
  /**
   * @param waveform Shape of the wave.
   * @param frequencyHz Base frequency in hertz.
   * @param durationSeconds Length of the sound.
   * @param gain Volume multiplier applied to every playback.
   */
  public constructor(
    public readonly waveform: Waveform,
    public readonly frequencyHz: number,
    public readonly durationSeconds: number,
    public readonly gain: number = 1,
  ) {
    if (frequencyHz <= 0) {
      throw new RangeError('Frequency must be positive.');
    }

    if (durationSeconds <= 0) {
      throw new RangeError('Duration must be positive.');
    }

    if (gain < 0) {
      throw new RangeError('Gain must not be negative.');
    }
  }
}
