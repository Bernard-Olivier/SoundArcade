import type { IAudio } from '../../abstractions/audio';
import { Input, type IInput } from '../../abstractions/input';
import type { IRenderer } from '../../abstractions/renderer';
import type { ITts } from '../../abstractions/tts';
import { Menu } from '../../domain/models/menu';
import { MenuItem } from '../../domain/models/menu-item';
import { SceneType, type IScene } from '../../domain/models/scene';
import type { SceneManager } from '../../domain/services/scene-manager';
import type { Theme } from '../../domain/theme';
import riverNoiseUrl from './assets/river-noise.mp3';
import { RunCommand } from './models/run-command';
import { SessionState } from './models/session-state';
import { RiverRunSession } from './river-run-session';
import { Gain, SoundId, SoundProfiles } from './run-constants';
import { RunCoordinator } from './run-coordinator';
import { PlayerController } from './services/player-controller';
import type { RandomSource } from './services/spawner';

const PAUSE_MENU_TITLE = 'Pause Menu';
const RESUME_LABEL = 'Resume';
const GAME_OVER_MENU_TITLE = 'Game Over';
const RESTART_LABEL = 'Restart';
const MAIN_MENU_LABEL = 'Main Menu';

/** Gameplay scene for RiverRun, including its pause and game over menus. */
export class RiverRunScene implements IScene {
  private readonly run: RunCoordinator;
  private readonly pauseMenu: Menu;
  private readonly gameOverMenu: Menu;

  public constructor(
    private readonly tts: ITts,
    private readonly audio: IAudio,
    private readonly input: IInput,
    private readonly renderer: IRenderer,
    theme: Theme,
    private readonly sceneManager: SceneManager,
    random?: RandomSource,
  ) {
    this.run = new RunCoordinator(
      new RiverRunSession(theme, undefined, random),
      renderer,
      tts,
      audio,
      new PlayerController(input),
    );
    this.pauseMenu = new Menu(input, tts, renderer, theme, PAUSE_MENU_TITLE, [
      new MenuItem(theme, RESUME_LABEL, () => {
        this.togglePause();
      }),
      this.createMainMenuItem(theme),
    ]);
    this.gameOverMenu = new Menu(input, tts, renderer, theme, GAME_OVER_MENU_TITLE, [
      new MenuItem(theme, RESTART_LABEL, () => {
        tts.stop();
        this.run.dispatchCommand(RunCommand.Restart);
      }),
      this.createMainMenuItem(theme),
    ]);

    audio.registerGeneratedSound(SoundId.Collision, SoundProfiles.Collision);
    audio.registerGeneratedSound(SoundId.ObstacleNoise, SoundProfiles.ObstacleNoise);
    audio.registerGeneratedSound(SoundId.LaneChange, SoundProfiles.LaneChange);
    audio.registerGeneratedSound(SoundId.Reward, SoundProfiles.Reward);
    audio.registerGeneratedSound(SoundId.RewardNoise, SoundProfiles.RewardNoise);
    audio.registerSound(SoundId.RiverNoise, riverNoiseUrl, Gain.RiverNoise);
  }

  public onEnter(): void {
    this.run.start();
  }

  public onExit(): void {
    this.audio.stopSound(SoundId.RiverNoise);
    this.renderer.resetCamera();
  }

  public onSuspend(): void {
    if (this.run.state === SessionState.Playing) {
      this.togglePause();
      this.pauseMenu.selectFirstItem();
    }
  }

  public onResume(): void {
    switch (this.run.state) {
      case SessionState.Playing:
        break;
      case SessionState.Paused:
        this.pauseMenu.announce();
        break;
      case SessionState.GameOver:
        this.tts.stop();
        this.run.announceOutcome();
        this.gameOverMenu.queueSelectedItem();
        break;
    }
  }

  public update(deltaTimeSeconds: number): void {
    switch (this.run.state) {
      case SessionState.Playing:
        this.updateRun(deltaTimeSeconds);
        break;
      case SessionState.Paused:
        if (this.input.inputPressed(Input.Back)) {
          this.togglePause();
        } else {
          this.pauseMenu.update();
        }
        break;
      case SessionState.GameOver:
        if (this.input.inputPressed(Input.Back)) {
          this.sceneManager.changeScene(SceneType.MainMenu);
        } else {
          this.gameOverMenu.update();
        }
        break;
    }
  }

  public render(): void {
    this.run.render();

    if (this.run.state === SessionState.Paused) {
      this.pauseMenu.render();
    } else if (this.run.state === SessionState.GameOver) {
      this.gameOverMenu.render();
    }
  }

  private updateRun(deltaTimeSeconds: number): void {
    this.run.tick(deltaTimeSeconds);

    if (this.run.state === SessionState.Paused) {
      this.pauseMenu.selectFirstItem();
    } else if (this.run.state === SessionState.GameOver) {
      // Queued, so the final score is heard first.
      this.gameOverMenu.queueFirstItem();
    }
  }

  private togglePause(): void {
    this.run.dispatchCommand(RunCommand.TogglePause);
  }

  private createMainMenuItem(theme: Theme): MenuItem {
    return new MenuItem(theme, MAIN_MENU_LABEL, () => {
      this.sceneManager.changeScene(SceneType.MainMenu);
    });
  }
}
