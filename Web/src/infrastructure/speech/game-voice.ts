import { clamp } from '../../abstractions/clamp';
import type { ISpeechChannel } from './speech-channel';

const LANGUAGE = 'en-US';

/** Speaks with the browser's built-in voice. */
export class GameVoice implements ISpeechChannel {
  private volume = 1;

  public constructor(private readonly synthesis: SpeechSynthesis) {}

  public speak(text: string): void {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANGUAGE;
    utterance.volume = this.volume;
    this.synthesis.speak(utterance);
  }

  public stop(): void {
    this.synthesis.cancel();
  }

  public setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
  }
}
