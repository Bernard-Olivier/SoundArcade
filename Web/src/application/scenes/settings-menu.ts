import { Input } from '../../abstractions/input';
import { ControlItem } from '../../domain/models/control-item';
import { Menu } from '../../domain/models/menu';

/** Menu whose controls can also be changed with left and right. */
export class SettingsMenu extends Menu {
  public override update(): void {
    super.update();

    if (!(this.selectedItem instanceof ControlItem)) {
      return;
    }

    if (this.input.inputPressed(Input.Left)) {
      this.selectedItem.cycle(-1);
    }

    if (this.input.inputPressed(Input.Right)) {
      this.selectedItem.cycle(1);
    }
  }
}
