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
const MAIN_MENU_LABEL = 'Main Menu';

/** Gameplay scene for RiverRun, including its pause menu. */
export class RiverRunScene implements IScene {
  private readonly run: RunCoordinator;
  private readonly pauseMenu: Menu;

  public constructor(
    tts: ITts,
    private readonly audio: IAudio,
    private readonly input: IInput,
    private readonly renderer: IRenderer,
    theme: Theme,
    sceneManager: SceneManager,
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
      new MenuItem(theme, MAIN_MENU_LABEL, () => {
        sceneManager.changeScene(SceneType.MainMenu);
      }),
    ]);

    audio.registerGeneratedSound(SoundId.Collision, SoundProfiles.Collision);
    audio.registerGeneratedSound(SoundId.ObstacleNoise, SoundProfiles.ObstacleNoise);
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
    if (this.isPaused()) {
      this.pauseMenu.announce();
    } else {
      this.run.announceOutcome();
    }
  }

  public update(deltaTimeSeconds: number): void {
    if (this.isPaused()) {
      if (this.input.inputPressed(Input.Back)) {
        this.togglePause();
      } else {
        this.pauseMenu.update();
      }

      return;
    }

    this.run.tick(deltaTimeSeconds);

    if (this.isPaused()) {
      this.pauseMenu.selectFirstItem();
    }
  }

  public render(): void {
    this.run.render();

    if (this.isPaused()) {
      this.pauseMenu.render();
    }
  }

  private isPaused(): boolean {
    return this.run.state === SessionState.Paused;
  }

  private togglePause(): void {
    this.run.dispatchCommand(RunCommand.TogglePause);
  }
}
