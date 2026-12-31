import type { Color } from './color';
import type { Vector3 } from './vector3';

/** Primitive drawing operations. Visuals are supplementary and never load-bearing. */
export interface IRenderer {
  /** Starts a new frame with a background color, discarding everything drawn before. */
  clear(color: Color): void;

  /** Shows everything drawn since {@link clear}. */
  present(): void;

  /** Draws a world-space box. */
  drawBox(center: Vector3, size: Vector3, color: Color): void;

  /** Draws a world-space sphere. */
  drawSphere(center: Vector3, radius: number, color: Color): void;

  /** Draws a world-space line. */
  drawLine(start: Vector3, end: Vector3, color: Color): void;

  /** Draws text with its top-left corner at a screen pixel position. */
  drawScreenText(x: number, y: number, text: string, fontSize: number, color: Color): void;

  /** Draws text centered on a screen pixel position. */
  drawScreenTextCentered(x: number, y: number, text: string, fontSize: number, color: Color): void;

  /** Draws a rectangle centered on a screen pixel position. */
  drawScreenBox(x: number, y: number, width: number, height: number, color: Color): void;

  /** Returns the screen width in pixels. */
  getScreenWidth(): number;

  /** Moves the camera along the track to follow a world position. */
  setCameraTarget(focusPosition: Vector3): void;

  /** Restores the default camera. */
  resetCamera(): void;
}
