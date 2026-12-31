import type { SoundProfile } from './sound-profile';
import type { Vector3 } from './vector3';

/**
 * Platform-agnostic audio playback, including positional sound.
 *
 * Assets may load in the background. Playing a sound that is still loading or failed to load does nothing:
 * cues are never delayed, because a late positional cue is misleading. Playing an unregistered sound throws.
 * The final volume, after gain and attenuation, is clamped to the range 0 to 1.
 */
export interface IAudio {
  /**
   * Registers a sound asset for later playback, replacing any sound with the same identifier.
   * Assets already loaded from the same URL are reused.
   * @param gain Per-asset volume multiplier, used to normalize loud or quiet recordings.
   */
  registerSound(soundId: string, assetUrl: string, gain?: number): void;

  /** Registers a generated sound for later playback, replacing any sound with the same identifier. */
  registerGeneratedSound(soundId: string, profile: SoundProfile): void;

  /**
   * Plays a non-positional sound.
   * @param pitch Pitch multiplier, where 1 is the asset's base pitch.
   */
  playSound(soundId: string, volume: number, pitch?: number): void;

  /**
   * Plays a sound from a world position, attenuated by distance from the listener.
   * Sources with a greater X than the listener are heard on the left; see `Vector3`.
   */
  playSoundAt(soundId: string, position: Vector3, volume: number, pitch?: number): void;

  /** Stops every playing instance of a sound. */
  stopSound(soundId: string): void;

  /** Sets the listener world position used by positional sounds. */
  setListenerPosition(position: Vector3): void;

  /** Sets the global volume in the range 0 to 1. */
  setMasterVolume(volume: number): void;
}
