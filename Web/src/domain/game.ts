/** Stable identity of a mini-game. */
export interface GameIdentity {
  readonly id: string;
  readonly displayName: string;
}

/** Contract every mini-game registers with the arcade. */
export interface IGame {
  readonly identity: GameIdentity;
}
