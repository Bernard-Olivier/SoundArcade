import type { IAudio } from '../../abstractions/audio';
import type { IRenderer } from '../../abstractions/renderer';
import type { ITts } from '../../abstractions/tts';
import type { RunCommand } from './models/run-command';
import { RunEventType, type RunEvent } from './models/run-event';
import type { SessionState } from './models/session-state';
import type { RiverRunSession } from './river-run-session';
import type { PlayerController } from './services/player-controller';

/** Feeds input into the session and passes the resulting events on to the platform. */
export class RunCoordinator {
  public constructor(
    private readonly session: RiverRunSession,
    private readonly renderer: IRenderer,
    private readonly tts: ITts,
    private readonly audio: IAudio,
    private readonly playerController: PlayerController,
  ) {}

  /** Lifecycle state of the run. */
  public get state(): SessionState {
    return this.session.state;
  }

  /** Starts a fresh run. */
  public start(): void {
    this.emit(this.session.start());
  }

  /** Handles this frame's input and advances the run. */
  public tick(deltaTimeSeconds: number): void {
    for (const command of this.playerController.readCommands()) {
      this.dispatchCommand(command);
    }

    this.emit(this.session.update(deltaTimeSeconds));
  }

  /** Applies a single command. */
  public dispatchCommand(command: RunCommand): void {
    this.emit(this.session.handleCommand(command));
  }

  /** Repeats the outcome of a finished run. */
  public announceOutcome(): void {
    this.emit(this.session.describeOutcome());
  }

  /** Draws the run. */
  public render(): void {
    this.session.render(this.renderer);
  }

  private emit(events: readonly RunEvent[]): void {
    // The listener must be current before positional sounds are placed around it.
    this.audio.setListenerPosition(this.session.player.position);

    for (const event of events) {
      switch (event.type) {
        case RunEventType.TextToSpeech:
          this.tts.speakAsync(event.text);
          break;
        case RunEventType.PlaySound:
          if (event.position === undefined) {
            this.audio.playSound(event.soundId, event.volume, event.pitch);
          } else {
            this.audio.playSoundAt(event.soundId, event.position, event.volume, event.pitch);
          }
          break;
        case RunEventType.StopSound:
          this.audio.stopSound(event.soundId);
          break;
      }
    }
  }
}
