import { describe, expect, it, vi } from 'vitest';
import type { IFrameLoop } from '../../../src/abstractions/frame-loop';
import { Input } from '../../../src/abstractions/input';
import { AppSettings, type ISettingsStore } from '../../../src/abstractions/settings-store';
import { SpeechOutput } from '../../../src/abstractions/tts';
import { ArcadeShell } from '../../../src/application/arcade-shell';
import { RiverRunGame } from '../../../src/games/river-run/river-run-game';
import { MockAudio } from '../mocks/mock-audio';
import { MockInput } from '../mocks/mock-input';
import { MockRenderer } from '../mocks/mock-renderer';
import { MockTts } from '../mocks/mock-tts';

class ManualFrameLoop implements IFrameLoop {
  public onFrame: ((deltaTimeSeconds: number) => void) | undefined;

  public start(onFrame: (deltaTimeSeconds: number) => void): void {
    this.onFrame = onFrame;
  }

  public stop(): void {
    this.onFrame = undefined;
  }
}

class MemorySettingsStore implements ISettingsStore {
  public readonly saved = new AppSettings();

  public load(): AppSettings {
    return this.saved;
  }

  public save(settings: AppSettings): void {
    this.saved.copyFrom(settings);
  }
}

function startArcade(configure: (settings: AppSettings) => void = () => undefined) {
  const audio = new MockAudio();
  const input = new MockInput();
  const tts = new MockTts();
  const settingsStore = new MemorySettingsStore();
  const frameLoop = new ManualFrameLoop();
  const onExit = vi.fn();
  configure(settingsStore.saved);
  const platform = { audio, input, renderer: new MockRenderer(), settingsStore, tts };
  const shell = new ArcadeShell(platform, frameLoop, [new RiverRunGame()], onExit);
  shell.start();

  /** Presses inputs one after another, a frame each, and returns what is being spoken. */
  const press = (...inputs: Input[]) => {
    for (const value of inputs) {
      input.press(value);
      frameLoop.onFrame?.(0.016);
    }

    return tts.spoken;
  };

  return { audio, tts, saved: settingsStore.saved, frameLoop, onExit, shell, press };
}

describe('ArcadeShell', () => {
  it('applies saved settings before announcing the main menu', () => {
    const { audio, tts } = startArcade((settings) => {
      settings.setMasterVolume(0.4);
      settings.setTtsVolume(0.6);
      settings.setSpeechOutput(SpeechOutput.ScreenReader);
    });

    expect([audio.masterVolume, tts.volume, tts.output]).toEqual([0.4, 0.6, SpeechOutput.ScreenReader]);
    expect(tts.spoken).toEqual(['Sound Arcade', 'Play']);
  });

  it('starts a run from the game selection menu', () => {
    const { press } = startArcade();

    expect(press(Input.Enter)).toEqual(['Select a Game', 'RiverRun']);
    expect(press(Input.Enter).at(-1)).toBe('Run started');
  });

  it('goes back one menu at a time', () => {
    const { press } = startArcade();

    press(Input.Enter);

    expect(press(Input.Back)).toEqual(['Sound Arcade', 'Play']);
  });

  it.each([
    ['the exit item', [Input.Up, Input.Enter]],
    ['back', [Input.Back]],
  ])('exits through %s, says so, and can start again', (_, inputs) => {
    const { press, frameLoop, onExit, shell, tts } = startArcade();

    expect(press(...inputs)).toEqual(['Sound Arcade closed. Press Enter to start again.']);
    expect(onExit).toHaveBeenCalledOnce();
    expect(frameLoop.onFrame).toBeUndefined();

    shell.start();
    expect(tts.spoken).toEqual(['Sound Arcade', 'Play']);
  });

  it('announces the current item again when the player returns, but only after leaving', () => {
    const { press, shell, tts } = startArcade();
    press(Input.Down);

    shell.resume();
    expect(tts.spoken).toEqual(['Settings']);

    shell.suspend();
    shell.resume();
    expect(tts.spoken).toEqual(['Sound Arcade', 'Settings']);
  });
});

describe('Settings menu', () => {
  function openSettings(configure?: (settings: AppSettings) => void) {
    const arcade = startArcade(configure);
    arcade.press(Input.Down, Input.Enter);
    return arcade;
  }

  it('announces the first control with its value', () => {
    expect(openSettings().tts.spoken).toEqual(['Settings Menu', 'Game Volume, 100']);
  });

  it('changes, announces and saves the game volume with left and right', () => {
    const { press, audio, saved } = openSettings();

    expect(press(Input.Left)).toEqual(['Game Volume, 80']);
    expect([audio.masterVolume, saved.masterVolume]).toEqual([0.8, 0.8]);

    expect(press(Input.Right, Input.Right)).toEqual(['Game Volume, 20']);
    expect([audio.masterVolume, saved.masterVolume]).toEqual([0.2, 0.2]);
  });

  it('changes, announces and saves the speech volume with enter', () => {
    const { press, tts, saved } = openSettings((settings) => {
      settings.setTtsVolume(0.4);
    });

    expect(press(Input.Down, Input.Enter)).toEqual(['Text to Speech Volume, 60']);
    expect([tts.volume, saved.ttsVolume]).toEqual([0.6, 0.6]);
  });

  it('switches the speech output, announcing the change on both outputs', () => {
    const { press, tts, saved } = openSettings();
    const outputs: [SpeechOutput, string][] = [];
    const speak = tts.speakAsync.bind(tts);
    tts.speakAsync = (text) => {
      outputs.push([tts.output, text]);
      speak(text);
    };

    press(Input.Down, Input.Down, Input.Enter);

    expect(outputs.slice(-2)).toEqual([
      [SpeechOutput.GameVoice, 'Speech Output, Screen Reader'],
      [SpeechOutput.ScreenReader, 'Speech Output, Screen Reader'],
    ]);
    expect(saved.speechOutput).toBe(SpeechOutput.ScreenReader);

    press(Input.Enter);
    expect([tts.output, saved.speechOutput]).toEqual([SpeechOutput.GameVoice, SpeechOutput.GameVoice]);
  });

  it('opens with saved volumes that are not menu levels', () => {
    const { tts } = openSettings((settings) => {
      settings.setMasterVolume(0.45);
    });

    expect(tts.spoken).toEqual(['Settings Menu', 'Game Volume, 40']);
  });
});
