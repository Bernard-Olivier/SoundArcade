import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppSettings } from '../../../src/abstractions/settings-store';
import { SpeechOutput } from '../../../src/abstractions/tts';
import { AnimationFrameLoop } from '../../../src/infrastructure/animation-frame-loop';
import { LocalStorageSettingsStore } from '../../../src/infrastructure/local-storage-settings-store';
import { SwitchableTts } from '../../../src/infrastructure/speech/switchable-tts';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SwitchableTts', () => {
  const createChannel = () => ({ speak: vi.fn(), stop: vi.fn(), setVolume: vi.fn() });

  it('speaks through the chosen output only', () => {
    const gameVoice = createChannel();
    const screenReader = createChannel();
    const tts = new SwitchableTts(gameVoice, screenReader);

    tts.speakAsync('one');
    tts.setOutput(SpeechOutput.ScreenReader);
    tts.speakAsync('two');

    expect(gameVoice.speak.mock.calls).toEqual([['one']]);
    expect(screenReader.speak.mock.calls).toEqual([['two']]);
  });

  it('stops both outputs, so nothing lingers after a switch', () => {
    const gameVoice = createChannel();
    const screenReader = createChannel();

    new SwitchableTts(gameVoice, screenReader).stop();

    expect(gameVoice.stop).toHaveBeenCalledOnce();
    expect(screenReader.stop).toHaveBeenCalledOnce();
  });

  it('moves to the screen reader for good once the game voice fails', () => {
    const gameVoice = createChannel();
    const screenReader = createChannel();
    const tts = new SwitchableTts(gameVoice, screenReader);

    tts.handleGameVoiceFailure('one');
    tts.speakAsync('two');

    expect(screenReader.speak.mock.calls).toEqual([['one'], ['two']]);
    expect(gameVoice.speak).not.toHaveBeenCalled();
  });

  it('falls back to the screen reader when the browser has no voice', () => {
    const screenReader = createChannel();

    new SwitchableTts(undefined, screenReader).speakAsync('hello');

    expect(screenReader.speak).toHaveBeenCalledWith('hello');
  });
});

describe('LocalStorageSettingsStore', () => {
  let stored: string | null;

  beforeEach(() => {
    stored = null;
    vi.stubGlobal('localStorage', {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    });
  });

  it('round-trips settings', () => {
    const settings = new AppSettings();
    settings.setMasterVolume(0.4);
    settings.setTtsVolume(0.6);
    settings.setSpeechOutput(SpeechOutput.ScreenReader);
    const store = new LocalStorageSettingsStore();

    store.save(settings);

    expect(store.load()).toEqual(settings);
  });

  it.each(['null', '5', '{"masterVolume":"loud","ttsVolume":null,"speechOutput":"telepathy"}'])(
    'uses defaults for stored value %s',
    (value) => {
      stored = value;

      expect(new LocalStorageSettingsStore().load()).toEqual(new AppSettings());
    },
  );

  it('survives corrupt and blocked storage', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    stored = '{';
    expect(new LocalStorageSettingsStore().load()).toEqual(new AppSettings());

    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => {
      new LocalStorageSettingsStore().save(new AppSettings());
    }).not.toThrow();
  });
});

describe('AnimationFrameLoop', () => {
  let callbacks: Map<number, FrameRequestCallback>;

  beforeEach(() => {
    let nextId = 1;
    callbacks = new Map();
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callbacks.set(nextId, callback);
      return nextId++;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => callbacks.delete(id));
  });

  function runFrame(time: number): void {
    const pending = [...callbacks.values()];
    callbacks.clear();
    for (const callback of pending) {
      callback(time);
    }
  }

  it('reports elapsed seconds, starting at zero and capped after a stall', () => {
    const deltas: number[] = [];
    new AnimationFrameLoop().start((delta) => deltas.push(delta));

    for (const time of [5000, 5016, 9000]) {
      runFrame(time);
    }

    expect(deltas[0]).toBe(0);
    expect(deltas[1]).toBeCloseTo(0.016);
    expect(deltas[2]).toBe(0.1);
  });

  it('can be stopped from within a frame and started again', () => {
    const loop = new AnimationFrameLoop();
    const onFrame = vi.fn(() => {
      loop.stop();
    });

    loop.start(onFrame);
    runFrame(0);
    runFrame(16);
    expect(onFrame).toHaveBeenCalledOnce();

    loop.start(onFrame);
    runFrame(5000);
    expect(onFrame).toHaveBeenLastCalledWith(0);
  });
});
