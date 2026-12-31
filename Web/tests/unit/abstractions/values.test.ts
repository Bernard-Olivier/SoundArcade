import { describe, expect, it } from 'vitest';
import { Color } from '../../../src/abstractions/color';
import { AppSettings } from '../../../src/abstractions/settings-store';
import { SoundProfile, Waveform } from '../../../src/abstractions/sound-profile';
import { SpeechOutput } from '../../../src/abstractions/tts';

describe('AppSettings', () => {
  it('defaults to full volume and the game voice', () => {
    const settings = new AppSettings();

    expect(settings.masterVolume).toBe(1);
    expect(settings.ttsVolume).toBe(1);
    expect(settings.speechOutput).toBe(SpeechOutput.GameVoice);
  });

  it('clamps volumes and copies every value', () => {
    const source = new AppSettings();
    source.setMasterVolume(-1);
    source.setTtsVolume(0.4);
    source.setSpeechOutput(SpeechOutput.ScreenReader);
    const copy = new AppSettings();

    copy.copyFrom(source);

    expect(copy).toEqual(source);
    expect(copy.masterVolume).toBe(0);
  });
});

describe('Color', () => {
  it.each(['#0B1026', '#0b102680'])('accepts %s', (hex) => {
    expect(new Color(hex).hex).toBe(hex);
  });

  it.each(['', '#FFF', '0B1026', '#GGGGGG'])('rejects "%s"', (hex) => {
    expect(() => new Color(hex)).toThrow(RangeError);
  });
});

describe('SoundProfile', () => {
  it.each([
    [0, 1, 1],
    [440, 0, 1],
    [440, 1, -1],
  ])('rejects frequency %f, duration %f, gain %f', (frequency, duration, gain) => {
    expect(() => new SoundProfile(Waveform.Sine, frequency, duration, gain)).toThrow(RangeError);
  });
});
