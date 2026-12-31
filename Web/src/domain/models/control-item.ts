import type { Color } from '../../abstractions/color';
import type { IRenderer } from '../../abstractions/renderer';
import { wrapIndex } from '../services/wrap-index';
import type { Theme } from '../theme';
import { MenuItem } from './menu-item';

const VALUE_TEXT_OFFSET_X = 160;
const VALUE_FONT_SIZE = 24;

/** One value a control can take, with the text shown and spoken for it. */
export interface ControlOption<T> {
  readonly value: T;
  readonly label: string;
}

/** Menu item that cycles through a fixed set of options. */
export class ControlItem<T = unknown> extends MenuItem {
  private readonly valueColor: Color;
  private selectedIndex: number;

  /**
   * @param options Options in cycling order.
   * @param initialValue Value selected at first; must be one of the options.
   * @param onValueChanged Called with the new value after every change.
   */
  public constructor(
    theme: Theme,
    displayText: string,
    private readonly options: readonly ControlOption<T>[],
    initialValue: T,
    private readonly onValueChanged: (value: T) => void,
  ) {
    super(theme, displayText, () => {
      this.cycle(1);
    });

    this.selectedIndex = options.findIndex((option) => option.value === initialValue);

    if (this.selectedIndex < 0) {
      throw new RangeError('Initial value must be one of the options.');
    }

    this.valueColor = theme.colorPalette.accent;
  }

  /** Currently selected value. */
  public get value(): T {
    return this.selectedOption.value;
  }

  public override get spokenText(): string {
    return `${this.displayText}, ${this.selectedOption.label}`;
  }

  /** Moves the selection by a number of options, wrapping at either end. */
  public cycle(offset: number): void {
    this.selectedIndex = wrapIndex(this.selectedIndex + offset, this.options.length);
    this.onValueChanged(this.value);
  }

  public override render(renderer: IRenderer, x: number, y: number, isSelected: boolean): void {
    super.render(renderer, x, y, isSelected);
    renderer.drawScreenText(
      x + VALUE_TEXT_OFFSET_X,
      y - VALUE_FONT_SIZE / 2,
      this.selectedOption.label,
      VALUE_FONT_SIZE,
      this.valueColor,
    );
  }

  private get selectedOption(): ControlOption<T> {
    const option = this.options[this.selectedIndex];

    if (option === undefined) {
      throw new RangeError('Selected option is out of range.');
    }

    return option;
  }
}
