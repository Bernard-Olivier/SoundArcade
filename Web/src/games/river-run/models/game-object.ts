import type { IRenderer } from '../../../abstractions/renderer';
import type { Vector3 } from '../../../abstractions/vector3';
import { GROUND_Y, LaneX } from '../run-constants';

const LANES: readonly number[] = [LaneX.Left, LaneX.Center, LaneX.Right];

/** Anything placed on a lane of the track. */
export abstract class GameObject {
  private currentPosition: Vector3;
  private nextNoiseAt = 0;

  protected constructor(position: Vector3) {
    GameObject.validatePosition(position);
    this.currentPosition = position;
  }

  /** World position, always on a lane at ground level. */
  public get position(): Vector3 {
    return this.currentPosition;
  }

  /**
   * Claims the object's next approach cue when one is due.
   * @returns True when the cue should play now.
   */
  public tryScheduleNoise(elapsedSeconds: number, interval: number): boolean {
    if (elapsedSeconds < this.nextNoiseAt) {
      return false;
    }

    this.nextNoiseAt = elapsedSeconds + interval;
    return true;
  }

  /** Draws the object. */
  public abstract render(renderer: IRenderer): void;

  /** Moves the object to another valid track position. */
  protected moveTo(position: Vector3): void {
    GameObject.validatePosition(position);
    this.currentPosition = position;
  }

  private static validatePosition(position: Vector3): void {
    if (!LANES.includes(position.x)) {
      throw new RangeError("Position x must be on one of the game's lanes.");
    }

    if (position.y !== GROUND_Y) {
      throw new RangeError(`Position y must equal the ground plane value ${GROUND_Y}.`);
    }
  }
}
