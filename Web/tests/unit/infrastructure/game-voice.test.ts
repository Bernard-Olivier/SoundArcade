import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameVoice } from '../../../src/infrastructure/speech/game-voice';

class FakeUtterance extends EventTarget {
  public voice: SpeechSynthesisVoice | null = null;
  public lang = '';
  public volume = 1;

  public constructor(public readonly text: string) {
    super();
  }

  public fail(error: SpeechSynthesisErrorCode): void {
    this.dispatchEvent(Object.assign(new Event('error'), { error }));
  }
}

function createGameVoice(voices: Partial<SpeechSynthesisVoice>[] = []) {
  const spoken: FakeUtterance[] = [];
  const onFailure = vi.fn();
  const synthesis = { getVoices: () => voices, speak: (utterance: FakeUtterance) => spoken.push(utterance) };
  const gameVoice = new GameVoice(synthesis as unknown as SpeechSynthesis, onFailure);
  return { gameVoice, onFailure, spoken };
}

describe('GameVoice', () => {
  beforeEach(() => {
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  });

  it('hands back text the browser could not speak', () => {
    const { gameVoice, onFailure, spoken } = createGameVoice();

    gameVoice.speak('Play');
    spoken[0]?.fail('synthesis-failed');

    expect(onFailure).toHaveBeenCalledExactlyOnceWith('Play');
  });

  it.each(['canceled', 'interrupted'] as const)('does not treat %s speech as a failure', (error) => {
    const { gameVoice, onFailure, spoken } = createGameVoice();

    gameVoice.speak('Play');
    spoken[0]?.fail(error);

    expect(onFailure).not.toHaveBeenCalled();
  });

  it.each([
    ['the default voice', [{ lang: 'en-GB', localService: true }, { lang: 'en-ZA', default: true }], 'en-ZA'],
    ['a voice on the device', [{ lang: 'en-US' }, { lang: 'en-GB', localService: true }], 'en-GB'],
    ['the language alone without an English voice', [{ lang: 'de-DE', default: true }], 'en-US'],
  ])('chooses %s', (_, voices, expectedLanguage) => {
    const { gameVoice, spoken } = createGameVoice(voices);

    gameVoice.speak('Play');

    expect(spoken[0]?.lang).toBe(expectedLanguage);
  });
});
