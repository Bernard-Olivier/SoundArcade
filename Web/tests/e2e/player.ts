import { expect, type Page } from '@playwright/test';

/** One sound that reached the speakers. */
export interface HeardSound {
  /** Seconds the sound lasts at its base pitch, which tells the game's sounds apart. */
  readonly duration: number;
  readonly pitch: number;
  readonly left: number;
  readonly right: number;
}

/** Conditions the arcade is opened under. */
export interface OpenOptions {
  /** Value every random choice in the game uses, from 0 to 1. */
  readonly random?: number;

  /** Turns 3D graphics off, which also makes long runs much faster to test. */
  readonly withoutGraphics?: boolean;
}

interface Recording {
  speech: { readonly text: string; readonly queuedAt: number }[];
  sounds: HeardSound[];
}

declare global {
  interface Window {
    recording: Recording;
  }
}

/** Drives the arcade the way a blind player does: by keyboard, listening to speech and sounds. */
export class Player {
  private constructor(private readonly page: Page) {}

  /** Opens the page with a controllable clock and recorded audio. */
  public static async open(
    page: Page,
    { random = 0.5, withoutGraphics = false }: OpenOptions = {},
  ): Promise<Player> {
    await page.clock.install();

    if (withoutGraphics) {
      await page.addInitScript(disableWebGl);
    }

    await page.addInitScript(recordAudio, random);
    await page.goto('/');
    return new Player(page);
  }

  /** Presses the focused Start button and waits for the main menu. */
  public async start(): Promise<void> {
    await this.pressStart();
    await this.expectSpeech(['Sound Arcade', 'Play']);
  }

  /** Presses Start once the page has loaded and focused it. */
  public async pressStart(): Promise<void> {
    await expect(this.page.getByRole('button', { name: 'Start' })).toBeFocused();
    await this.page.keyboard.press('Enter');
  }

  /** Starts the arcade and a run. */
  public async startRun(): Promise<void> {
    await this.start();
    await this.press('Enter', 'Enter');
    await this.expectSpeech(['Select a Game', 'RiverRun', 'Run started']);
  }

  /** Presses keys one at a time, letting the game react to each. */
  public async press(...keys: string[]): Promise<void> {
    for (const key of keys) {
      await this.page.keyboard.press(key);
      await this.wait(0.05);
    }
  }

  /** Lets game time pass. */
  public async wait(seconds: number): Promise<void> {
    await this.page.clock.runFor(seconds * 1000);
  }

  /** Asserts exactly what the game voice said since the last check, without speech cut off before it was heard. */
  public async expectSpeech(expected: string[]): Promise<void> {
    await this.wait(0.05);
    expect(await this.takeSpeech()).toEqual(expected);
  }

  /** Returns what the game voice said since the last check. */
  public async takeSpeech(): Promise<string[]> {
    return this.page.evaluate(() => window.recording.speech.splice(0).map((speech) => speech.text));
  }

  /** Returns the sounds played since the last check. */
  public async takeSounds(): Promise<HeardSound[]> {
    return this.page.evaluate(() => window.recording.sounds.splice(0));
  }
}

/** Runs in the page before the game loads: makes 3D graphics unavailable, as on some devices. */
function disableWebGl(): void {
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the right `this` below
  const getContext = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    return type.startsWith('webgl') ? null : getContext.call(this, type, ...rest);
  } as typeof HTMLCanvasElement.prototype.getContext;
}

/** Runs in the page before the game loads: records speech and sounds, and fixes randomness. */
function recordAudio(random: number): void {
  const recording: Recording = { speech: [], sounds: [] };
  window.recording = recording;
  Math.random = () => random;

  // Available voices differ between machines, so only the requests are recorded.
  window.speechSynthesis.speak = (utterance) => {
    recording.speech.push({ text: utterance.text, queuedAt: performance.now() });
  };
  window.speechSynthesis.cancel = () => {
    // Speech cancelled in the same moment it was queued is never heard.
    recording.speech = recording.speech.filter((speech) => speech.queuedAt < performance.now());
  };

  const connections = new Map<AudioNode, AudioNode[]>();
  // eslint-disable-next-line @typescript-eslint/unbound-method -- applied with the right `this` below
  const connect = AudioNode.prototype.connect as (...args: unknown[]) => unknown;
  AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
    if (args[0] instanceof AudioNode) {
      connections.set(this, [...(connections.get(this) ?? []), args[0]]);

      // Channel volumes are the gains feeding inputs 0 (left) and 1 (right) of a merger.
      if (args[0] instanceof ChannelMergerNode) {
        Object.assign(this, { mergerInput: args[2] });
      }
    }

    return connect.apply(this, args);
  } as typeof AudioNode.prototype.connect;

  // eslint-disable-next-line @typescript-eslint/unbound-method -- applied with the right `this` below
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args) {
    const gains = (connections.get(this) ?? []) as (GainNode & { mergerInput: number })[];
    const volumeOf = (channel: number): number => gains.find((gain) => gain.mergerInput === channel)?.gain.value ?? 0;
    recording.sounds.push({
      duration: this.buffer?.duration ?? 0,
      pitch: this.playbackRate.value,
      left: volumeOf(0),
      right: volumeOf(1),
    });
    start.apply(this, args);
  };
}
