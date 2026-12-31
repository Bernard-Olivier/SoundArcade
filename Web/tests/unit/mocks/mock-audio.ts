import type { IAudio } from '../../../src/abstractions/audio';
import { Vector3 } from '../../../src/abstractions/vector3';

/** One recorded playback request. */
export interface Playback {
  readonly soundId: string;
  readonly position: Vector3 | undefined;
  readonly listenerPosition: Vector3;
  readonly volume: number;
  readonly pitch: number;
}

/** Records audio requests. */
export class MockAudio implements IAudio {
  public readonly registeredSoundIds = new Set<string>();
  public readonly playbacks: Playback[] = [];
  public readonly stoppedSoundIds: string[] = [];
  public listenerPosition = Vector3.zero;
  public masterVolume = 1;

  public registerSound(soundId: string): void {
    this.registeredSoundIds.add(soundId);
  }

  public registerGeneratedSound(soundId: string): void {
    this.registeredSoundIds.add(soundId);
  }

  public playSound(soundId: string, volume: number, pitch = 1): void {
    this.playbacks.push({ soundId, position: undefined, listenerPosition: this.listenerPosition, volume, pitch });
  }

  public playSoundAt(soundId: string, position: Vector3, volume: number, pitch = 1): void {
    this.playbacks.push({ soundId, position, listenerPosition: this.listenerPosition, volume, pitch });
  }

  public stopSound(soundId: string): void {
    this.stoppedSoundIds.push(soundId);
  }

  public setListenerPosition(position: Vector3): void {
    this.listenerPosition = position;
  }

  public setMasterVolume(volume: number): void {
    this.masterVolume = volume;
  }
}
