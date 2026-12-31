import type { SoundProfile } from './sound-profile';
import type { Vector3 } from './vector3';

/** Platform-agnostic audio playback, including positional sound. */
export interface IAudio {
  /**
   * Registers a sound asset for later playback. Registering the same asset again is harmless.
   * @param gain Per-asset volume multiplier, used to normalize loud or quiet recordings.
   */
  registerSound(soundId: string, assetUrl: string, gain?: number): void;

  /** Registers a procedurally generated sound for later playback. */
  registerGeneratedSound(soundId: string, profile: SoundProfile): void;

  /**
   * Plays a non-positional sound.
   * @param pitch Pitch multiplier, where 1 is the asset's base pitch.
   */
  playSound(soundId: string, volume: number, pitch?: number): void;

  /** Plays a sound from a world position, panned and attenuated relative to the listener. */
  playSoundAt(soundId: string, position: Vector3, volume: number, pitch?: number): void;

  /** Stops every playing instance of a sound. */
  stopSound(soundId: string): void;

  /** Sets the listener world position used by positional sounds. */
  setListenerPosition(position: Vector3): void;

  /** Sets the global volume in the range 0 to 1. */
  setMasterVolume(volume: number): void;
}
