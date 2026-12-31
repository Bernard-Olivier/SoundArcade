import { describe, expect, it } from 'vitest';
import { Theme } from '../../../src/domain/theme';
import { RunCommand } from '../../../src/games/river-run/models/run-command';
import {
  playSound,
  RunEventType,
  speak,
  stopSound,
  type PlaySoundEvent,
  type RunEvent,
} from '../../../src/games/river-run/models/run-event';
import { SessionState } from '../../../src/games/river-run/models/session-state';
import { RiverRunSession } from '../../../src/games/river-run/river-run-session';
import { DEFAULT_SETTINGS, type RiverRunSettings } from '../../../src/games/river-run/river-run-settings';
import { LaneX, Pitch, SoundId, Speech, Volume } from '../../../src/games/river-run/run-constants';
import { seededRandom } from '../mocks/seeded-random';

const FRAME = 0.016;
const STATIONARY: Partial<RiverRunSettings> = { startingPlayerSpeed: 0, maxPlayerSpeedIncrease: 0, approachNoiseRadius: 10 };

/** Starts a run with time-based scoring off, unless a test turns it on. */
function startSession(overrides: Partial<RiverRunSettings> = {}) {
  const session = new RiverRunSession(
    new Theme(),
    { ...DEFAULT_SETTINGS, scoringPerSecond: 0, ...overrides },
    seededRandom(1),
  );
  session.start();
  return session;
}

function findSound(events: readonly RunEvent[], soundId: SoundId): PlaySoundEvent | undefined {
  return events.find(
    (event): event is PlaySoundEvent => event.type === RunEventType.PlaySound && event.soundId === soundId,
  );
}

/** Returns the obstacle cue heard when standing still with one obstacle ahead. */
function hearObstacle(laneX: number, z: number): PlaySoundEvent {
  const session = startSession(STATIONARY);
  session.queueObstacle(laneX, z);
  const cue = findSound(session.update(FRAME), SoundId.ObstacleNoise);

  if (cue === undefined) {
    throw new Error('Expected an obstacle cue.');
  }

  return cue;
}

describe('RiverRunSession scoring', () => {
  it('scores over time, carrying fractions between frames', () => {
    const session = startSession({ scoringPerSecond: 5 });

    session.update(0.3);
    expect(session.score).toBe(1);
    session.update(0.1);
    expect(session.score).toBe(2);
  });

  it('announces every score milestone passed', () => {
    const session = startSession({ scoringPerSecond: 25, scoreAnnouncementStep: 10 });

    expect(session.update(1)).toEqual(expect.arrayContaining([speak('Score 10'), speak('Score 20')]));
    expect(session.update(FRAME)).not.toContainEqual(speak('Score 20'));
  });
});

describe('RiverRunSession movement', () => {
  it('speeds up with distance to a cap', () => {
    const session = startSession({ startingPlayerSpeed: 2, playerSpeedIncreasePerZUnit: 1, maxPlayerSpeedIncrease: 1 });

    session.update(0.1);
    expect(session.player.speed).toBeCloseTo(2.2);
    session.update(1);
    expect(session.player.speed).toBe(3);
  });

  it('spawns objects as the player advances', () => {
    const session = startSession({ spawnZ: 1, spawnDistanceMin: 1, spawnDistanceMax: 1, playerSpeedIncreasePerZUnit: 0 });

    const furthestZ = () => Math.max(...[...session.obstacles, ...session.pickups].map((object) => object.position.z));

    session.update(1);
    expect(furthestZ()).toBe(2);
    session.update(1);
    expect(furthestZ()).toBe(3);
  });

  it('changes lanes only while playing', () => {
    const session = startSession();

    session.handleCommand(RunCommand.MoveLeft);
    expect(session.player.position.x).toBe(LaneX.Left);

    session.handleCommand(RunCommand.TogglePause);
    session.handleCommand(RunCommand.MoveRight);
    expect(session.player.position.x).toBe(LaneX.Left);
  });
});

describe('RiverRunSession lane change sound', () => {
  it('is heard on the side of the lane entered', () => {
    const session = startSession();
    const heardOffset = (command: RunCommand) => {
      const sound = findSound(session.handleCommand(command), SoundId.LaneChange);
      return (sound?.position?.x ?? NaN) - session.player.position.x;
    };

    expect(heardOffset(RunCommand.MoveLeft)).toBe(LaneX.Left);
    expect(heardOffset(RunCommand.MoveRight)).toBe(LaneX.Center);
    expect(heardOffset(RunCommand.MoveRight)).toBe(LaneX.Right);
  });

  it('is silent when already on the outer lane', () => {
    const session = startSession();
    session.handleCommand(RunCommand.MoveLeft);

    expect(session.handleCommand(RunCommand.MoveLeft)).toEqual([]);
  });
});

describe('RiverRunSession lifecycle', () => {
  it('is over until started', () => {
    expect(new RiverRunSession(new Theme()).state).toBe(SessionState.GameOver);
  });

  it('pauses and resumes with announcements, standing still while paused', () => {
    const session = startSession();

    expect(session.handleCommand(RunCommand.TogglePause)).toEqual([speak(Speech.Paused)]);
    expect(session.state).toBe(SessionState.Paused);
    expect(session.update(1)).toEqual([]);
    expect(session.player.position.z).toBe(0);

    expect(session.handleCommand(RunCommand.TogglePause)).toEqual([speak(Speech.Resumed)]);
    expect(session.state).toBe(SessionState.Playing);
  });

  it('ends when the last life is lost and restarts cleanly', () => {
    const session = startSession({ startingLives: 1 });
    expect(session.describeOutcome()).toEqual([]);
    session.queuePickup(LaneX.Center, 0);
    session.update(FRAME);
    session.queueObstacle(LaneX.Center, 0);

    const events = session.update(FRAME);

    expect(events).toEqual([
      speak('Hit. 0 lives left'),
      playSound(SoundId.Collision),
      speak('Game over. Final score 25'),
    ]);
    expect(session.state).toBe(SessionState.GameOver);
    expect(session.describeOutcome()).toEqual([speak('Game over. Final score 25')]);

    expect(session.handleCommand(RunCommand.Restart)).toEqual([speak(Speech.RunStarted)]);
    expect(session.state).toBe(SessionState.Playing);
    expect([session.lives, session.score, session.player.position.z]).toEqual([1, 0, 0]);
  });

  it('leaves nothing behind from the previous run after a restart', () => {
    const session = startSession({ startingLives: 1, scoringPerSecond: 10, scoreAnnouncementStep: 10 });
    session.queueObstacle(LaneX.Left, 90);
    session.queuePickup(LaneX.Left, 90);
    // Plays on past several spawns and milestones until something is hit.
    while (session.state === SessionState.Playing) {
      session.update(0.1);
    }

    session.handleCommand(RunCommand.Restart);
    expect([session.obstacles, session.pickups]).toEqual([[], []]);

    const events = session.update(1);
    const [spawned] = [...session.obstacles, ...session.pickups];
    expect(spawned?.position.z).toBeGreaterThan(DEFAULT_SETTINGS.spawnZ);
    expect(spawned?.position.z).toBeLessThan(DEFAULT_SETTINGS.spawnZ + DEFAULT_SETTINGS.spawnDistanceMax);
    expect(events).toContainEqual(speak('Score 10'));
    expect(findSound(events, SoundId.RiverNoise)).toBeDefined();
  });

  it('ignores restart while playing', () => {
    const session = startSession();
    session.update(1);

    expect(session.handleCommand(RunCommand.Restart)).toEqual([]);
    expect(session.player.position.z).toBeGreaterThan(0);
  });
});

describe('RiverRunSession objects', () => {
  it('costs one life per obstacle hit and keeps playing', () => {
    const session = startSession();
    session.queueObstacle(LaneX.Center, 0);

    expect(session.update(FRAME)).toEqual(
      expect.arrayContaining([speak('Hit. 2 lives left'), playSound(SoundId.Collision)]),
    );
    session.update(FRAME);

    expect(session.lives).toBe(2);
    expect(session.state).toBe(SessionState.Playing);
  });

  it('collects a pickup once for a bonus', () => {
    const session = startSession();
    session.queuePickup(LaneX.Center, 0);

    const events = session.update(FRAME);
    session.update(FRAME);

    expect(session.score).toBe(25);
    expect(events).toContainEqual(speak('Pickup. Plus 25'));
    expect(findSound(events, SoundId.Reward)?.volume).toBe(Volume.PickupCollected);
  });

  it('handles several objects touched in one frame', () => {
    const session = startSession();
    session.queueObstacle(LaneX.Center, 0);
    session.queueObstacle(LaneX.Center, 0.1);
    session.queuePickup(LaneX.Center, 0);
    session.queuePickup(LaneX.Center, 0.1);

    session.update(FRAME);

    expect([session.lives, session.score]).toEqual([1, 50]);
  });

  it.each([
    [SoundId.ObstacleNoise, 'queueObstacle'],
    [SoundId.RewardNoise, 'queuePickup'],
  ] as const)('repeats the %s cue at its interval, then stops it once passed', (soundId, queue) => {
    const session = startSession({ startingPlayerSpeed: 1, playerSpeedIncreasePerZUnit: 0, approachNoiseInterval: 0.75 });
    session[queue](LaneX.Left, 2);

    expect(findSound(session.update(0.5), soundId)?.position?.x).toBe(LaneX.Left);
    expect(findSound(session.update(0.5), soundId)).toBeUndefined();
    expect(findSound(session.update(0.5), soundId)).toBeDefined();
    expect(session.update(1)).toContainEqual(stopSound(soundId));
    expect(session.update(FRAME)).not.toContainEqual(stopSound(soundId));
  });

  it('plays no approach cue beyond the radius', () => {
    const session = startSession(STATIONARY);
    session.queueObstacle(LaneX.Center, 10.1);

    expect(findSound(session.update(FRAME), SoundId.ObstacleNoise)).toBeUndefined();
  });

  it('makes nearer obstacles louder, using straight-line distance', () => {
    expect(hearObstacle(LaneX.Center, 2).volume).toBeGreaterThan(hearObstacle(LaneX.Center, 9).volume);
    expect(hearObstacle(LaneX.Left, 5).volume).toBeLessThan(hearObstacle(LaneX.Center, 5).volume);
    expect(hearObstacle(LaneX.Center, 5).volume).toBeCloseTo(0.305);
  });

  it('raises the obstacle pitch only in the final stretch', () => {
    expect(hearObstacle(LaneX.Center, 2.6).pitch).toBe(Pitch.ObstacleNoiseFar);
    expect(hearObstacle(LaneX.Center, 1).pitch).toBeCloseTo(1.3);
  });

  it('plays the river on both sides at its interval', () => {
    const session = startSession(STATIONARY);
    const riverXs = (events: readonly RunEvent[]) =>
      events.flatMap((event) =>
        event.type === RunEventType.PlaySound && event.soundId === SoundId.RiverNoise ? [event.position?.x] : [],
      );

    expect(riverXs(session.update(FRAME))).toEqual([7, -7]);
    expect(riverXs(session.update(1))).toEqual([]);
    expect(riverXs(session.update(1))).toEqual([7, -7]);
  });
});
