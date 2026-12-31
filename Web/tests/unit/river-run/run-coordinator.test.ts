import { describe, expect, it } from 'vitest';
import { Theme } from '../../../src/domain/theme';
import { RiverRunSession } from '../../../src/games/river-run/river-run-session';
import { LaneX, SoundId } from '../../../src/games/river-run/run-constants';
import { RunCoordinator } from '../../../src/games/river-run/run-coordinator';
import { PlayerController } from '../../../src/games/river-run/services/player-controller';
import { MockAudio } from '../mocks/mock-audio';
import { MockInput } from '../mocks/mock-input';
import { MockRenderer } from '../mocks/mock-renderer';
import { MockTts } from '../mocks/mock-tts';
import { seededRandom } from '../mocks/seeded-random';

function startRun() {
  const audio = new MockAudio();
  const session = new RiverRunSession(new Theme(), undefined, seededRandom(1));
  const run = new RunCoordinator(
    session,
    new MockRenderer(),
    new MockTts(),
    audio,
    new PlayerController(new MockInput()),
  );
  run.start();
  return { audio, run, session };
}

function findPlayback(audio: MockAudio, soundId: string) {
  return audio.playbacks.find((playback) => playback.soundId === soundId);
}

describe('RunCoordinator', () => {
  it('passes on position and rising pitch, then stops the cue once the obstacle is passed', () => {
    const { audio, run, session } = startRun();
    session.queueObstacle(LaneX.Left, 1);

    run.tick(0.1);
    const cue = findPlayback(audio, SoundId.ObstacleNoise);
    expect(cue?.position?.x).toBe(LaneX.Left);
    expect(cue?.pitch).toBeGreaterThan(1);
    expect(audio.stoppedSoundIds).toEqual([]);

    run.tick(1);
    expect(audio.stoppedSoundIds).toEqual([SoundId.ObstacleNoise]);
  });

  it('plays collisions without a position', () => {
    const { audio, run, session } = startRun();
    session.queueObstacle(LaneX.Center, 0);

    run.tick(0.1);

    const collision = findPlayback(audio, SoundId.Collision);
    expect(collision).toMatchObject({ position: undefined, volume: 1, pitch: 1 });
  });
});
