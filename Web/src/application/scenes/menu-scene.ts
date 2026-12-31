import { Input, type IInput } from '../../abstractions/input';
import type { Menu } from '../../domain/models/menu';
import { SceneType, type IScene } from '../../domain/models/scene';
import type { SceneManager } from '../../domain/services/scene-manager';

/** Scene consisting of one menu, left with the back input. */
export class MenuScene implements IScene {
  /** @param backScene Scene shown when the player goes back. */
  public constructor(
    private readonly menu: Menu,
    private readonly input: IInput,
    private readonly sceneManager: SceneManager,
    private readonly backScene: SceneType,
  ) {}

  public onEnter(): void {
    this.menu.selectFirstItem();
  }

  public onExit(): void {
    // Menus hold nothing that needs cleaning up.
  }

  public onSuspend(): void {
    // Menus wait for the player by nature.
  }

  public onResume(): void {
    this.menu.announce();
  }

  public update(): void {
    if (this.input.inputPressed(Input.Back)) {
      this.sceneManager.changeScene(this.backScene);
    } else {
      this.menu.update();
    }
  }

  public render(): void {
    this.menu.render();
  }
}
