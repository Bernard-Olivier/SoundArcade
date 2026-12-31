import type { IRenderer } from '../../../src/abstractions/renderer';

/** Renderer that records screen text and camera resets, and ignores everything else. */
export class MockRenderer implements IRenderer {
  public readonly screenTexts: string[] = [];
  public isCameraReset = true;

  public clear(): void {}
  public present(): void {}
  public drawBox(): void {}
  public drawSphere(): void {}
  public drawLine(): void {}
  public drawScreenBox(): void {}

  public setCameraTarget(): void {
    this.isCameraReset = false;
  }

  public resetCamera(): void {
    this.isCameraReset = true;
  }

  public drawScreenText(_x: number, _y: number, text: string): void {
    this.screenTexts.push(text);
  }

  public drawScreenTextCentered(_x: number, _y: number, text: string): void {
    this.screenTexts.push(text);
  }

  public getScreenWidth(): number {
    return 1280;
  }
}
