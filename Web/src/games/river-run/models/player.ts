import type { Color } from '../../../abstractions/color';
import type { IRenderer } from '../../../abstractions/renderer';
import { Vector3 } from '../../../abstractions/vector3';
import { GROUND_Y, LaneX } from '../run-constants';
import { GameObject } from './game-object';

const RENDER_RADIUS = 0.35;

/** Runner that advances along the track and switches lanes. */
export class Player extends GameObject {
  private readonly maxSpeed: number;
  private currentSpeed: number;

  /**
   * @param speed Starting forward speed.
   * @param speedIncreasePerZUnit Speed gained per unit travelled.
   * @param maxSpeedIncrease Most speed that can be gained over the starting speed.
   */
  public constructor(
    private readonly color: Color,
    position: Vector3,
    speed: number,
    private readonly speedIncreasePerZUnit: number,
    maxSpeedIncrease: number,
  ) {
    super(position);
    this.currentSpeed = speed;
    this.maxSpeed = speed + maxSpeedIncrease;
  }

  /** Current forward speed. */
  public get speed(): number {
    return this.currentSpeed;
  }

  /** Moves one lane left, unless already on the left lane. */
  public moveLeft(): void {
    if (this.position.x < LaneX.Left) {
      this.moveToLane(this.position.x + LaneX.Width);
    }
  }

  /** Moves one lane right, unless already on the right lane. */
  public moveRight(): void {
    if (this.position.x > LaneX.Right) {
      this.moveToLane(this.position.x - LaneX.Width);
    }
  }

  /** Moves forward for a time step, then speeds up according to the distance covered. */
  public advance(deltaTimeSeconds: number): void {
    const distance = this.currentSpeed * deltaTimeSeconds;
    this.moveTo(new Vector3(this.position.x, this.position.y, this.position.z + distance));
    this.currentSpeed = Math.min(this.maxSpeed, this.currentSpeed + distance * this.speedIncreasePerZUnit);
  }

  public override render(renderer: IRenderer): void {
    renderer.drawSphere(this.position, RENDER_RADIUS, this.color);
  }

  private moveToLane(x: number): void {
    this.moveTo(new Vector3(x, GROUND_Y, this.position.z));
  }
}
