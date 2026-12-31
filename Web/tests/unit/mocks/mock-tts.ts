import { SpeechOutput, type ITts } from '../../../src/abstractions/tts';

/** Records speech, keeping what is still queued after the last stop. */
export class MockTts implements ITts {
  public spoken: string[] = [];
  /** Everything ever spoken, regardless of stops. */
  public readonly history: string[] = [];
  public volume = 1;
  public output = SpeechOutput.GameVoice;

  public get lastSpokenText(): string | undefined {
    return this.spoken.at(-1);
  }

  public speakAsync(text: string): void {
    this.spoken.push(text);
    this.history.push(text);
  }

  public stop(): void {
    this.spoken = [];
  }

  public setVolume(volume: number): void {
    this.volume = volume;
  }

  public setOutput(output: SpeechOutput): void {
    this.output = output;
  }
}
