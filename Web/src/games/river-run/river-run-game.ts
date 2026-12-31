import type { GameIdentity, IGame } from '../../domain/game';

/** Registers RiverRun with the arcade. */
export class RiverRunGame implements IGame {
  public readonly identity: GameIdentity = { id: 'river-run', displayName: 'RiverRun' };
}
