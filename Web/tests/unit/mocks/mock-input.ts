import type { IInput, Input } from '../../../src/abstractions/input';

/** Input whose presses are queued by the test and consumed by the first poll. */
export class MockInput implements IInput {
  private readonly pressed = new Set<Input>();

  public press(input: Input): void {
    this.pressed.add(input);
  }

  public update(): void {}

  public inputPressed(input: Input): boolean {
    return this.pressed.delete(input);
  }
}
