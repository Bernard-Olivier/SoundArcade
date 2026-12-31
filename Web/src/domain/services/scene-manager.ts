import { SceneType, type IScene } from '../models/scene';

/** Builds scenes on demand. */
export interface ISceneFactory {
  /** Creates the scene for a type. */
  createScene(sceneType: Exclude<SceneType, SceneType.Exit>): IScene;
}

/** Tracks the active scene and performs transitions. */
export class SceneManager {
  private activeScene: IScene | undefined;
  private sceneFactory: ISceneFactory | undefined;
  private exitHandler: (() => void) | undefined;

  /** Sets the factory used to build scenes. May only be called once. */
  public setSceneFactory(sceneFactory: ISceneFactory): void {
    if (this.sceneFactory !== undefined) {
      throw new Error('The scene factory may only be set once.');
    }

    this.sceneFactory = sceneFactory;
  }

  /** Sets the callback run after the active scene has exited because the player chose to exit. */
  public setExitHandler(exitHandler: () => void): void {
    this.exitHandler = exitHandler;
  }

  /** Exits the active scene and enters a new one of the given type. */
  public changeScene(sceneType: SceneType): void {
    if (sceneType === SceneType.Exit) {
      this.activeScene?.onExit();
      this.activeScene = undefined;
      this.exitHandler?.();
      return;
    }

    if (this.sceneFactory === undefined) {
      throw new Error('The scene factory must be set before requesting a scene change.');
    }

    const nextScene = this.sceneFactory.createScene(sceneType);
    this.activeScene?.onExit();
    this.activeScene = nextScene;
    nextScene.onEnter();
  }

  /** Advances the active scene by one frame. */
  public update(deltaTimeSeconds: number): void {
    this.activeScene?.update(deltaTimeSeconds);
  }

  /** Draws the active scene. */
  public render(): void {
    this.activeScene?.render();
  }

  /** Tells the active scene that the player has left the app. */
  public suspend(): void {
    this.activeScene?.onSuspend();
  }

  /** Tells the active scene that the player has returned to the app. */
  public resume(): void {
    this.activeScene?.onResume();
  }
}
