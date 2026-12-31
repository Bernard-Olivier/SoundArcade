/** Where spoken text is sent. */
export enum SpeechOutput {
  /** The game speaks with its own voice. */
  GameVoice = 'game-voice',

  /** Text is handed to the player's own screen reader. */
  ScreenReader = 'screen-reader',
}

/** Queued text-to-speech. */
export interface ITts {
  /** Queues text to be spoken after anything already queued, even if it repeats earlier text. */
  speakAsync(text: string): void;

  /**
   * Drops everything queued on every output and stops current speech.
   * A screen reader cannot be silenced by the game; there, the next text asks to interrupt instead.
   */
  stop(): void;

  /** Sets the speech volume in the range 0 to 1. Has no effect on a screen reader. */
  setVolume(volume: number): void;

  /** Chooses where subsequent text is sent. Text already queued on the old output still plays. */
  setOutput(output: SpeechOutput): void;
}
