import { describe, expect, it } from 'vitest';
import { Input } from '../../../src/abstractions/input';
import { Vector3 } from '../../../src/abstractions/vector3';
import { Theme } from '../../../src/domain/theme';
import { Player } from '../../../src/games/river-run/models/player';
import { RunCommand } from '../../../src/games/river-run/models/run-command';
import { GROUND_Y, LaneX } from '../../../src/games/river-run/run-constants';
import { PlayerController } from '../../../src/games/river-run/services/player-controller';
import { MockInput } from '../mocks/mock-input';

const STARTING_SPEED = 2;

function createPlayer(laneX: number = LaneX.Center) {
  return new Player(new Theme().colorPalette.tertiary, new Vector3(laneX, GROUND_Y, 0), STARTING_SPEED, 0, 0);
}

describe('Player', () => {
  it.each([
    [LaneX.Right, LaneX.Center],
    [LaneX.Center, LaneX.Left],
    [LaneX.Left, LaneX.Left],
  ])('moves left from lane %i to %i', (from, to) => {
    const player = createPlayer(from);

    player.moveLeft();

    expect(player.position.x).toBe(to);
  });

  it.each([
    [LaneX.Left, LaneX.Center],
    [LaneX.Center, LaneX.Right],
    [LaneX.Right, LaneX.Right],
  ])('moves right from lane %i to %i', (from, to) => {
    const player = createPlayer(from);

    player.moveRight();

    expect(player.position.x).toBe(to);
  });

  it('advances by speed times delta and keeps its distance when changing lanes', () => {
    const player = createPlayer();

    player.advance(0.5);
    player.moveLeft();

    expect(player.position).toEqual(new Vector3(LaneX.Left, GROUND_Y, STARTING_SPEED * 0.5));
  });

  it('rejects positions off the lanes or the ground', () => {
    expect(() => createPlayer(1)).toThrow(RangeError);
    expect(
      () => new Player(new Theme().colorPalette.tertiary, new Vector3(LaneX.Center, 1, 0), 1, 0, 0),
    ).toThrow(RangeError);
  });
});

describe('PlayerController', () => {
  it('returns commands for pressed inputs', () => {
    const input = new MockInput();
    for (const pressed of [Input.Left, Input.Right, Input.Back, Input.Enter]) {
      input.press(pressed);
    }

    expect(new PlayerController(input).readCommands()).toEqual([
      RunCommand.MoveLeft,
      RunCommand.MoveRight,
      RunCommand.TogglePause,
      RunCommand.Restart,
    ]);
  });

  it('returns nothing when no inputs are pressed', () => {
    expect(new PlayerController(new MockInput()).readCommands()).toEqual([]);
  });
});
