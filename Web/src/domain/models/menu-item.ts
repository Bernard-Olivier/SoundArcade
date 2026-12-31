import type { Color } from '../../abstractions/color';
import type { IRenderer } from '../../abstractions/renderer';
import type { Theme } from '../theme';

const ITEM_WIDTH = 280;
const ITEM_HEIGHT = 44;

/** Selectable menu entry that runs an action when pressed. */
export class MenuItem {
  private readonly color: Color;
  private readonly textColor: Color;
  private readonly fontSize: number;

  public constructor(
    theme: Theme,
    public readonly displayText: string,
    public readonly onPressed: () => void,
  ) {
    this.color = theme.colorPalette.primary;
    this.textColor = theme.colorPalette.accent;
    this.fontSize = theme.fontSize;
  }

  /** Text announced when the item gains focus. */
  public get spokenText(): string {
    return this.displayText;
  }

  /** Draws the item centered on a screen position. */
  public render(renderer: IRenderer, x: number, y: number, isSelected: boolean): void {
    renderer.drawScreenBox(x, y, ITEM_WIDTH, ITEM_HEIGHT, isSelected ? this.textColor : this.color);
    renderer.drawScreenTextCentered(x, y, this.displayText, this.fontSize, isSelected ? this.color : this.textColor);
  }
}
