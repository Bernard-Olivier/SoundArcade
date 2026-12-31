import { Input, type IInput } from '../abstractions/input';

const KEY_MAPPINGS: ReadonlyMap<string, Input> = new Map([
  ['ArrowUp', Input.Up],
  ['ArrowDown', Input.Down],
  ['ArrowLeft', Input.Left],
  ['ArrowRight', Input.Right],
  ['Enter', Input.Enter],
  ['Escape', Input.Back],
]);

/** Keyboard implementation of input polling. */
export class KeyboardInput implements IInput {
  private received = new Set<Input>();
  private current: ReadonlySet<Input> = new Set();

  /** @param target Element that has focus while the game is being played. */
  public constructor(target: HTMLElement) {
    target.addEventListener('keydown', (event) => {
      this.onKeyDown(event);
    });
  }

  public update(): void {
    this.current = this.received;
    this.received = new Set();
  }

  public inputPressed(input: Input): boolean {
    return this.current.has(input);
  }

  private onKeyDown(event: KeyboardEvent): void {
    const input = KEY_MAPPINGS.get(event.key);

    // Combinations such as Alt+Left belong to the browser or screen reader.
    if (input === undefined || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    event.preventDefault();

    if (!event.repeat) {
      this.received.add(input);
    }
  }
}
