import type { IAudio } from '../abstractions/audio';
import type { IInput } from '../abstractions/input';
import type { IRenderer } from '../abstractions/renderer';
import type { AppSettings, ISettingsStore } from '../abstractions/settings-store';
import type { ITts } from '../abstractions/tts';
import type { IGame } from '../domain/game';
import { Menu } from '../domain/models/menu';
import { MenuItem } from '../domain/models/menu-item';
import { SceneType, type IScene } from '../domain/models/scene';
import type { ISceneFactory, SceneManager } from '../domain/services/scene-manager';
import type { Theme } from '../domain/theme';
import { RiverRunScene } from '../games/river-run/river-run-scene';
import { MenuScene } from './scenes/menu-scene';
import { MenuText } from './scenes/menu-text';
import { createSettingsControls } from './scenes/settings-controls';
import { SettingsMenu } from './scenes/settings-menu';

/** Platform services shared by all scenes. */
export interface Platform {
  readonly audio: IAudio;
  readonly input: IInput;
  readonly renderer: IRenderer;
  readonly settingsStore: ISettingsStore;
  readonly tts: ITts;
}

/** Builds the arcade's menus and gameplay scenes. */
export class SceneFactory implements ISceneFactory {
  public constructor(
    private readonly platform: Platform,
    private readonly settings: AppSettings,
    private readonly theme: Theme,
    private readonly games: readonly IGame[],
    private readonly sceneManager: SceneManager,
  ) {}

  public createScene(sceneType: Exclude<SceneType, SceneType.Exit>): IScene {
    switch (sceneType) {
      case SceneType.MainMenu:
        return this.createMainMenu();
      case SceneType.GameSelectionMenu:
        return this.createGameSelectionMenu();
      case SceneType.SettingsMenu:
        return this.createSettingsMenu();
      case SceneType.Run:
        return this.createRun();
    }
  }

  private createMainMenu(): IScene {
    return this.createMenuScene(
      this.createMenu(MenuText.MainMenuTitle, [
        this.createLink(MenuText.PlayLabel, SceneType.GameSelectionMenu),
        this.createLink(MenuText.SettingsLabel, SceneType.SettingsMenu),
        this.createLink(MenuText.ExitLabel, SceneType.Exit),
      ]),
      SceneType.Exit,
    );
  }

  private createGameSelectionMenu(): IScene {
    return this.createMenuScene(
      this.createMenu(MenuText.GameSelectionTitle, [
        ...this.games.map((game) => this.createLink(game.identity.displayName, SceneType.Run)),
        this.createLink(MenuText.BackLabel, SceneType.MainMenu),
      ]),
      SceneType.MainMenu,
    );
  }

  private createSettingsMenu(): IScene {
    const { audio, input, renderer, settingsStore, tts } = this.platform;

    return this.createMenuScene(
      new SettingsMenu(input, tts, renderer, this.theme, MenuText.SettingsMenuTitle, [
        ...createSettingsControls(this.theme, this.settings, settingsStore, audio, tts),
        this.createLink(MenuText.BackLabel, SceneType.MainMenu),
      ]),
      SceneType.MainMenu,
    );
  }

  private createRun(): IScene {
    const { audio, input, renderer, tts } = this.platform;
    return new RiverRunScene(tts, audio, input, renderer, this.theme, this.sceneManager);
  }

  private createMenuScene(menu: Menu, backScene: SceneType): IScene {
    return new MenuScene(menu, this.platform.input, this.sceneManager, backScene);
  }

  private createMenu(title: string, items: readonly MenuItem[]): Menu {
    const { input, renderer, tts } = this.platform;
    return new Menu(input, tts, renderer, this.theme, title, items);
  }

  private createLink(label: string, sceneType: SceneType): MenuItem {
    return new MenuItem(this.theme, label, () => {
      this.sceneManager.changeScene(sceneType);
    });
  }
}
