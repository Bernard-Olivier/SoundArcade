/** Drives the application once per display frame. */
export interface IFrameLoop {
  /**
   * Starts calling back every frame until {@link stop}.
   * @param onFrame Receives the seconds elapsed since the previous frame.
   */
  start(onFrame: (deltaTimeSeconds: number) => void): void;

  /** Stops the loop. */
  stop(): void;
}
