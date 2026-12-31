/** In-game actions that platforms map to physical keys, buttons or gestures. */
export enum Input {
  Up = 'up',
  Down = 'down',
  Left = 'left',
  Right = 'right',

  /** Confirm or activate. */
  Enter = 'enter',

  /** Back, cancel or pause. */
  Back = 'back',
}

/** Per-frame input polling for gameplay and menus. */
export interface IInput {
  /** Starts a new frame: presses received since the previous call become visible to {@link inputPressed}. */
  update(): void;

  /** Returns true when an input was pressed this frame. Holding a key down counts once. */
  inputPressed(input: Input): boolean;
}
