import { MAX_FRAME_SECONDS, type IFrameLoop } from '../abstractions/frame-loop';

const MILLISECONDS_PER_SECOND = 1000;

/** Frame loop driven by the browser's display refresh. */
export class AnimationFrameLoop implements IFrameLoop {
  private requestId: number | undefined;

  public start(onFrame: (deltaTimeSeconds: number) => void): void {
    this.stop();
    let previousTime: number | undefined;

    const runFrame = (time: number): void => {
      // Requested first, so that stopping from within the callback cancels it.
      this.requestId = requestAnimationFrame(runFrame);
      const elapsedSeconds = (time - (previousTime ?? time)) / MILLISECONDS_PER_SECOND;
      previousTime = time;
      onFrame(Math.min(elapsedSeconds, MAX_FRAME_SECONDS));
    };

    this.requestId = requestAnimationFrame(runFrame);
  }

  public stop(): void {
    if (this.requestId !== undefined) {
      cancelAnimationFrame(this.requestId);
      this.requestId = undefined;
    }
  }
}
