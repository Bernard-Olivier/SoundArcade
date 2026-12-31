import { SpeechOutput, type ITts } from '../../abstractions/tts';
import type { ISpeechChannel } from './speech-channel';

/** Sends speech to the output the player chose. */
export class SwitchableTts implements ITts {
  private output = SpeechOutput.GameVoice;
  private hasGameVoiceFailed = false;

  /** @param gameVoice Missing in browsers without speech synthesis; the screen reader is then always used. */
  public constructor(
    private readonly gameVoice: ISpeechChannel | undefined,
    private readonly screenReader: ISpeechChannel,
  ) {}

  public speakAsync(text: string): void {
    const channel = this.output === SpeechOutput.GameVoice && !this.hasGameVoiceFailed ? this.gameVoice : undefined;
    (channel ?? this.screenReader).speak(text);
  }

  public stop(): void {
    this.gameVoice?.stop();
    this.screenReader.stop();
  }

  public setVolume(volume: number): void {
    this.gameVoice?.setVolume(volume);
  }

  public setOutput(output: SpeechOutput): void {
    this.output = output;
  }

  /** Delivers text the game voice could not speak, and stops relying on that voice until the page is reloaded. */
  public handleGameVoiceFailure(text: string): void {
    this.hasGameVoiceFailed = true;
    this.screenReader.speak(text);
  }
}
