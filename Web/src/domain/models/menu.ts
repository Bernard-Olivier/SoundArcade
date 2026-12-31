import { Input, type IInput } from '../../abstractions/input';
import type { IRenderer } from '../../abstractions/renderer';
import type { ITts } from '../../abstractions/tts';
import { wrapIndex } from '../services/wrap-index';
import type { Theme } from '../theme';
import type { MenuItem } from './menu-item';

const START_Y = 350;
const TITLE_OFFSET_Y = 80;
const ITEM_SPACING = 60;
const TITLE_FONT_SIZE_OFFSET = 4;

/** Vertical menu navigated with up, down and enter, announcing each item as it gains focus. */
export class Menu {
  private selectedIndex = 0;

  public constructor(
    protected readonly input: IInput,
    private readonly tts: ITts,
    private readonly renderer: IRenderer,
    private readonly theme: Theme,
    private readonly title: string,
    private readonly items: readonly MenuItem[],
  ) {
    if (items.length === 0) {
      throw new RangeError('Menu must contain at least one item.');
    }
  }

  /** Selects the first item, announcing the menu title and the item. */
  public selectFirstItem(): void {
    this.selectedIndex = 0;
    this.announce();
  }

  /** Selects the first item, announcing it after anything already being said, such as why the menu opened. */
  public queueFirstItem(): void {
    this.selectedIndex = 0;
    this.queueSelectedItem();
  }

  /** Announces the selected item after anything already being said. */
  public queueSelectedItem(): void {
    this.tts.speakAsync(this.selectedItem.spokenText);
  }

  /** Announces the menu title and the selected item. */
  public announce(): void {
    this.tts.stop();
    this.tts.speakAsync(this.title);
    this.queueSelectedItem();
  }

  /** Handles navigation and presses for one frame. */
  public update(): void {
    const movedUp = this.input.inputPressed(Input.Up);
    const movedDown = this.input.inputPressed(Input.Down);

    if (movedUp || movedDown) {
      this.selectedIndex = wrapIndex(this.selectedIndex + Number(movedDown) - Number(movedUp), this.items.length);
      this.tts.stop();
      this.queueSelectedItem();
    }

    if (this.input.inputPressed(Input.Enter)) {
      this.selectedItem.onPressed();
    }
  }

  /** Draws the title and items. */
  public render(): void {
    const centerX = this.renderer.getScreenWidth() / 2;

    this.renderer.drawScreenTextCentered(
      centerX,
      START_Y - TITLE_OFFSET_Y,
      this.title,
      this.theme.fontSize + TITLE_FONT_SIZE_OFFSET,
      this.theme.colorPalette.tertiary,
    );

    for (const [index, item] of this.items.entries()) {
      item.render(this.renderer, centerX, START_Y + index * ITEM_SPACING, index === this.selectedIndex);
    }
  }

  /** Item that currently has focus. */
  protected get selectedItem(): MenuItem {
    const item = this.items[this.selectedIndex];

    if (item === undefined) {
      throw new RangeError('Selected item is out of range.');
    }

    return item;
  }
}
