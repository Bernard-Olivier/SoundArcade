import { describe, expect, it } from 'vitest';
import { Input } from '../../../src/abstractions/input';
import { SceneType, type IScene } from '../../../src/domain/models/scene';
import { SceneManager } from '../../../src/domain/services/scene-manager';
import { Theme } from '../../../src/domain/theme';
import { RiverRunScene } from '../../../src/games/river-run/river-run-scene';
import { SoundId } from '../../../src/games/river-run/run-constants';
import { MockAudio } from '../mocks/mock-audio';
import { MockInput } from '../mocks/mock-input';
import { MockRenderer } from '../mocks/mock-renderer';
import { MockTts } from '../mocks/mock-tts';
import { seededRandom } from '../mocks/seeded-random';

const FRAME = 0.1;

class IdleScene implements IScene {
  public onEnter(): void {}
  public onExit(): void {}
  public onSuspend(): void {}
  public onResume(): void {}
  public update(): void {}
  public render(): void {}
}

function enterScene() {
  const audio = new MockAudio();
  const input = new MockInput();
  const renderer = new MockRenderer();
  const tts = new MockTts();
  const sceneManager = new SceneManager();
  const requestedScenes: SceneType[] = [];
  const scene = new RiverRunScene(tts, audio, input, renderer, new Theme(), sceneManager, seededRandom(1));
  sceneManager.setSceneFactory({
    createScene: (sceneType) => {
      requestedScenes.push(sceneType);
      return sceneType === SceneType.Run ? scene : new IdleScene();
    },
  });
  sceneManager.changeScene(SceneType.Run);

  /** Runs one frame with some inputs pressed. */
  const frame = (...pressed: Input[]) => {
    pressed.forEach((value) => {
      input.press(value);
    });
    scene.update(FRAME);
  };

  return { audio, renderer, tts, scene, requestedScenes, frame };
}

describe('RiverRunScene', () => {
  it('registers every sound and announces the start', () => {
    const { audio, tts } = enterScene();

    expect(audio.registeredSoundIds).toEqual(new Set(Object.values(SoundId)));
    expect(tts.spoken).toEqual(['Run started']);
  });

  it('places sounds around the current player position', () => {
    const { audio, frame } = enterScene();

    frame();
    frame();

    expect(audio.playbacks[0]?.listenerPosition.z).toBeCloseTo(0.1);
    expect(audio.listenerPosition.z).toBeCloseTo(0.2, 1);
  });

  it('opens the pause menu on back and resumes on back', () => {
    const { frame, renderer, scene, tts } = enterScene();

    frame(Input.Back);
    scene.render();
    expect(tts.spoken).toEqual(['Pause Menu', 'Resume']);
    expect(renderer.screenTexts).toContain('Pause Menu');

    frame(Input.Back);
    expect(tts.lastSpokenText).toBe('Resumed');
  });

  it('leaves for the main menu from the pause menu, silencing the river and resetting the camera', () => {
    const { audio, frame, renderer, requestedScenes, scene } = enterScene();
    scene.render();
    expect(renderer.isCameraReset).toBe(false);

    frame(Input.Back);
    frame(Input.Down);
    frame(Input.Enter);

    expect(requestedScenes).toEqual([SceneType.Run, SceneType.MainMenu]);
    expect(audio.stoppedSoundIds).toContain(SoundId.RiverNoise);
    expect(renderer.isCameraReset).toBe(true);
  });

  it('pauses when the player leaves the app and announces where they are on return', () => {
    const { frame, scene, audio, tts } = enterScene();

    scene.onSuspend();
    const { z } = audio.listenerPosition;
    frame();
    expect(audio.listenerPosition.z).toBe(z);

    tts.stop();
    scene.onSuspend();
    scene.onResume();
    expect(tts.spoken).toEqual(['Pause Menu', 'Resume']);
  });

  it('draws score and lives', () => {
    const { renderer, scene } = enterScene();

    scene.render();

    expect(renderer.screenTexts).toEqual(['Score: 0', 'Lives: 3']);
  });

  describe('at game over', () => {
    /** Runs until the player, who never moves, has lost every life. */
    function reachGameOver() {
      const arcade = enterScene();

      for (let index = 0; index < 5000 && arcade.tts.lastSpokenText !== 'Restart'; index++) {
        arcade.frame();
      }

      return arcade;
    }

    it('offers a restart after announcing the score', () => {
      const { frame, renderer, scene, tts } = reachGameOver();

      expect(tts.spoken.slice(-2)).toEqual([expect.stringMatching(/^Game over\. Final score \d+$/), 'Restart']);
      scene.render();
      expect(renderer.screenTexts).toContain('Game Over');

      frame(Input.Enter);
      expect(tts.spoken).toEqual(['Run started']);
    });

    it.each([
      ['the main menu item', [Input.Down, Input.Enter]],
      ['back', [Input.Back]],
    ])('leaves for the main menu through %s', (_, inputs) => {
      const { frame, requestedScenes } = reachGameOver();

      for (const input of inputs) {
        frame(input);
      }

      expect(requestedScenes.at(-1)).toBe(SceneType.MainMenu);
    });

    it('repeats the score and selected item when the player returns', () => {
      const { frame, scene, tts } = reachGameOver();
      frame(Input.Down);

      scene.onResume();

      expect(tts.spoken).toEqual([expect.stringMatching(/^Game over/), 'Main Menu']);
    });
  });
});
