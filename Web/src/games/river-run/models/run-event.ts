import type { Vector3 } from '../../../abstractions/vector3';
import { Pitch, Volume, type SoundId } from '../run-constants';

/** Kinds of feedback a run can request. */
export enum RunEventType {
  PlaySound = 'play-sound',
  StopSound = 'stop-sound',
  TextToSpeech = 'text-to-speech',
}

/** Requests a sound, positional when a position is given. */
export interface PlaySoundEvent {
  readonly type: RunEventType.PlaySound;
  readonly soundId: SoundId;
  readonly position: Vector3 | undefined;
  readonly volume: number;
  readonly pitch: number;
}

/** Requests that a sound stops. */
export interface StopSoundEvent {
  readonly type: RunEventType.StopSound;
  readonly soundId: SoundId;
}

/** Requests spoken text. */
export interface TextToSpeechEvent {
  readonly type: RunEventType.TextToSpeech;
  readonly text: string;
}

/** Feedback returned by the session for the game to pass on to the platform. */
export type RunEvent = PlaySoundEvent | StopSoundEvent | TextToSpeechEvent;

/** Creates a play sound event. Omit the position for a non-positional sound. */
export function playSound(
  soundId: SoundId,
  position?: Vector3,
  volume: number = Volume.Full,
  pitch: number = Pitch.Base,
): PlaySoundEvent {
  return { type: RunEventType.PlaySound, soundId, position, volume, pitch };
}

/** Creates a stop sound event. */
export function stopSound(soundId: SoundId): StopSoundEvent {
  return { type: RunEventType.StopSound, soundId };
}

/** Creates a text-to-speech event. */
export function speak(text: string): TextToSpeechEvent {
  return { type: RunEventType.TextToSpeech, text };
}
