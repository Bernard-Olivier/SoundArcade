import { clamp } from '../../abstractions/clamp';
import type { ISpeechChannel } from './speech-channel';

const LANGUAGE = 'en-US';
const LANGUAGE_PREFIX = 'en';

/** Errors caused by stopping speech on purpose. */
const EXPECTED_ERRORS: readonly SpeechSynthesisErrorCode[] = ['canceled', 'interrupted'];

/** Speaks with the browser's built-in voice. */
export class GameVoice implements ISpeechChannel {
  /** Kept until spoken, because some browsers drop the events of utterances nothing refers to. */
  private readonly activeUtterances = new Set<SpeechSynthesisUtterance>();
  private volume = 1;

  /** @param onFailure Called with text the browser could not speak, for example because it has no voices. */
  public constructor(
    private readonly synthesis: SpeechSynthesis,
    private readonly onFailure: (text: string) => void,
  ) {}

  public speak(text: string): void {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = this.chooseVoice();
    utterance.voice = voice;
    utterance.lang = voice?.lang ?? LANGUAGE;
    utterance.volume = this.volume;
    utterance.addEventListener('end', () => {
      this.activeUtterances.delete(utterance);
    });
    utterance.addEventListener('error', (event) => {
      this.activeUtterances.delete(utterance);

      if (!EXPECTED_ERRORS.includes(event.error)) {
        this.onFailure(text);
      }
    });
    this.activeUtterances.add(utterance);
    this.synthesis.speak(utterance);
  }

  public stop(): void {
    this.synthesis.cancel();
  }

  public setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
  }

  /** Prefers the player's default voice, then one on the device, which responds faster than a network voice. */
  private chooseVoice(): SpeechSynthesisVoice | null {
    const voices = this.synthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith(LANGUAGE_PREFIX));
    return voices.find((voice) => voice.default) ?? voices.find((voice) => voice.localService) ?? null;
  }
}
