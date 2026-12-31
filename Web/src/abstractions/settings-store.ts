import { clamp } from './clamp';
import { SpeechOutput } from './tts';

const MINIMUM_VOLUME = 0;
const MAXIMUM_VOLUME = 1;

/** Player preferences that persist between visits. */
export class AppSettings {
  private currentMasterVolume = MAXIMUM_VOLUME;
  private currentTtsVolume = MAXIMUM_VOLUME;
  private currentSpeechOutput = SpeechOutput.GameVoice;

  /** Master volume in the range 0 to 1. */
  public get masterVolume(): number {
    return this.currentMasterVolume;
  }

  /** Text-to-speech volume in the range 0 to 1. */
  public get ttsVolume(): number {
    return this.currentTtsVolume;
  }

  /** Where spoken text is sent. */
  public get speechOutput(): SpeechOutput {
    return this.currentSpeechOutput;
  }

  /** Sets the master volume, clamped to the range 0 to 1. */
  public setMasterVolume(volume: number): void {
    this.currentMasterVolume = clamp(volume, MINIMUM_VOLUME, MAXIMUM_VOLUME);
  }

  /** Sets the text-to-speech volume, clamped to the range 0 to 1. */
  public setTtsVolume(volume: number): void {
    this.currentTtsVolume = clamp(volume, MINIMUM_VOLUME, MAXIMUM_VOLUME);
  }

  /** Sets where spoken text is sent. */
  public setSpeechOutput(output: SpeechOutput): void {
    this.currentSpeechOutput = output;
  }

  /** Copies all values from another settings instance. */
  public copyFrom(other: AppSettings): void {
    this.setMasterVolume(other.masterVolume);
    this.setTtsVolume(other.ttsVolume);
    this.setSpeechOutput(other.speechOutput);
  }
}

/** Persistence for application settings. */
export interface ISettingsStore {
  /** Loads persisted settings, or defaults when nothing valid is stored. */
  load(): AppSettings;

  /** Persists settings. */
  save(settings: AppSettings): void;
}
