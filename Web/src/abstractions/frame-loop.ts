/**
 * Longest time step a frame may report. After a stall, game time slows down rather than
 * jumping the player past obstacles that were never announced.
 */
export const MAX_FRAME_SECONDS = 0.1;

/** Drives the application once per display frame. */
export interface IFrameLoop {
  /**
   * Starts calling back every frame until {@link stop}.
   * @param onFrame Receives the seconds elapsed since the previous frame, capped at {@link MAX_FRAME_SECONDS}.
   */
  start(onFrame: (deltaTimeSeconds: number) => void): void;

  /** Stops the loop. */
  stop(): void;
}
