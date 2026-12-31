/** Where spoken text is sent. */
export enum SpeechOutput {
  /** The game speaks with its own voice. */
  GameVoice = 'game-voice',

  /** Text is handed to the player's own screen reader. */
  ScreenReader = 'screen-reader',
}

/** Queued text-to-speech. */
export interface ITts {
  /** Queues text to be spoken after anything already queued. */
  speakAsync(text: string): void;

  /** Stops current speech and drops everything queued. */
  stop(): void;

  /** Sets the speech volume in the range 0 to 1. Has no effect on a screen reader. */
  setVolume(volume: number): void;

  /** Chooses where subsequent text is sent. Text already queued is left to finish. */
  setOutput(output: SpeechOutput): void;
}
