import { Input, type IInput } from '../../../abstractions/input';
import { RunCommand } from '../models/run-command';

const COMMANDS: readonly (readonly [Input, RunCommand])[] = [
  [Input.Left, RunCommand.MoveLeft],
  [Input.Right, RunCommand.MoveRight],
  [Input.Back, RunCommand.TogglePause],
  [Input.Enter, RunCommand.Restart],
];

/** Translates inputs into run commands. */
export class PlayerController {
  public constructor(private readonly input: IInput) {}

  /** Returns the commands requested this frame. */
  public readCommands(): readonly RunCommand[] {
    return COMMANDS.filter(([input]) => this.input.inputPressed(input)).map(([, command]) => command);
  }
}
