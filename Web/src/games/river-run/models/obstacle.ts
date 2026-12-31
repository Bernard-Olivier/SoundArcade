import type { Color } from '../../../abstractions/color';
import type { IRenderer } from '../../../abstractions/renderer';
import { Vector3 } from '../../../abstractions/vector3';
import { GameObject } from './game-object';

const RENDER_SIZE = new Vector3(0.6, 0.6, 0.6);

/** Hazard that costs a life when hit. */
export class Obstacle extends GameObject {
  public constructor(
    position: Vector3,
    private readonly color: Color,
  ) {
    super(position);
  }

  public override render(renderer: IRenderer): void {
    renderer.drawBox(this.position, RENDER_SIZE, this.color);
  }
}
