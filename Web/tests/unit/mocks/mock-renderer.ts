import type { IRenderer } from '../../../src/abstractions/renderer';

/** Renderer that records screen text and ignores everything else. */
export class MockRenderer implements IRenderer {
  public readonly screenTexts: string[] = [];

  public clear(): void {}
  public present(): void {}
  public drawBox(): void {}
  public drawSphere(): void {}
  public drawLine(): void {}
  public drawScreenBox(): void {}
  public setCameraTarget(): void {}
  public resetCamera(): void {}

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
