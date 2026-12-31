/** One way of getting text spoken to the player. */
export interface ISpeechChannel {
  /** Queues text after anything already queued. */
  speak(text: string): void;

  /** Drops queued text and stops, or asks to interrupt, current speech. */
  stop(): void;

  /** Sets the volume in the range 0 to 1, where the channel supports it. */
  setVolume(volume: number): void;
}
