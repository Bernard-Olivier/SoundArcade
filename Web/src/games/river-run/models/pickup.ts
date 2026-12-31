import type { Color } from '../../../abstractions/color';
import type { IRenderer } from '../../../abstractions/renderer';
import type { Vector3 } from '../../../abstractions/vector3';
import { GameObject } from './game-object';

const RENDER_RADIUS = 0.25;

/** Collectible that awards bonus score. */
export class Pickup extends GameObject {
  public constructor(
    position: Vector3,
    private readonly color: Color,
  ) {
    super(position);
  }

  public override render(renderer: IRenderer): void {
    renderer.drawSphere(this.position, RENDER_RADIUS, this.color);
  }
}
