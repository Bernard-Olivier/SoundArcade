import type { IFrameLoop } from '../abstractions/frame-loop';
import { AppSettings } from '../abstractions/settings-store';
import type { IGame } from '../domain/game';
import { SceneType } from '../domain/models/scene';
import { SceneManager } from '../domain/services/scene-manager';
import { Theme } from '../domain/theme';
import { SceneFactory, type Platform } from './scene-factory';
import { MenuText } from './scenes/menu-text';

/** Hosts the arcade: applies settings, runs the frame loop and drives the scenes. */
export class ArcadeShell {
  private readonly theme = new Theme();
  private readonly settings = new AppSettings();
  private readonly sceneManager = new SceneManager();
  private isSuspended = false;

  /** @param onExit Called after the player exits the arcade. */
  public constructor(
    private readonly platform: Platform,
    private readonly frameLoop: IFrameLoop,
    games: readonly IGame[],
    onExit: () => void,
  ) {
    this.sceneManager.setSceneFactory(
      new SceneFactory(platform, this.settings, this.theme, games, this.sceneManager),
    );
    this.sceneManager.setExitHandler(() => {
      this.frameLoop.stop();
      this.platform.tts.stop();
      this.platform.tts.speakAsync(MenuText.ExitAnnouncement);
      onExit();
    });
  }

  /** Opens the main menu and starts running. Can be called again after the player has exited. */
  public start(): void {
    const { audio, settingsStore, tts } = this.platform;
    this.settings.copyFrom(settingsStore.load());
    audio.setMasterVolume(this.settings.masterVolume);
    tts.setVolume(this.settings.ttsVolume);
    tts.setOutput(this.settings.speechOutput);

    this.isSuspended = false;
    this.sceneManager.changeScene(SceneType.MainMenu);
    this.frameLoop.start((deltaTimeSeconds) => {
      this.runFrame(deltaTimeSeconds);
    });
  }

  /** Call when the player leaves the game, for example by switching to another tab. */
  public suspend(): void {
    if (!this.isSuspended) {
      this.isSuspended = true;
      this.sceneManager.suspend();
    }
  }

  /** Call when the player returns to the game. */
  public resume(): void {
    if (this.isSuspended) {
      this.isSuspended = false;
      this.sceneManager.resume();
    }
  }

  private runFrame(deltaTimeSeconds: number): void {
    const { input, renderer } = this.platform;
    input.update();
    this.sceneManager.update(deltaTimeSeconds);
    renderer.clear(this.theme.colorPalette.background);
    this.sceneManager.render();
    renderer.present();
  }
}
