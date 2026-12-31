/** Scenes the arcade can switch to. */
export enum SceneType {
  MainMenu = 'main-menu',
  GameSelectionMenu = 'game-selection-menu',
  SettingsMenu = 'settings-menu',
  Run = 'run',
  Exit = 'exit',
}

/** A menu or gameplay screen driven by the scene manager. */
export interface IScene {
  /** Called when the scene becomes active. */
  onEnter(): void;

  /** Called when the scene stops being active. */
  onExit(): void;

  /** Called when the player leaves the app, for example by switching tabs, while the scene is active. */
  onSuspend(): void;

  /** Called when the player returns after {@link onSuspend}; announces where they are. */
  onResume(): void;

  /** Advances the scene by one frame. */
  update(deltaTimeSeconds: number): void;

  /** Draws the scene. */
  render(): void;
}
