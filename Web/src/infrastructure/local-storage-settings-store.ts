import { AppSettings, type ISettingsStore } from '../abstractions/settings-store';
import { SpeechOutput } from '../abstractions/tts';

const STORAGE_KEY = 'sound-arcade.settings';

/** Settings persistence in the browser's local storage. */
export class LocalStorageSettingsStore implements ISettingsStore {
  public load(): AppSettings {
    const settings = new AppSettings();
    const stored = this.read();

    if (typeof stored !== 'object' || stored === null) {
      return settings;
    }

    // Stored values may be outdated or hand-edited, so each one is used only when valid.
    if ('masterVolume' in stored && typeof stored.masterVolume === 'number') {
      settings.setMasterVolume(stored.masterVolume);
    }

    if ('ttsVolume' in stored && typeof stored.ttsVolume === 'number') {
      settings.setTtsVolume(stored.ttsVolume);
    }

    if ('speechOutput' in stored) {
      const speechOutput = Object.values(SpeechOutput).find((output) => output === stored.speechOutput);
      settings.setSpeechOutput(speechOutput ?? settings.speechOutput);
    }

    return settings;
  }

  public save(settings: AppSettings): void {
    const { masterVolume, ttsVolume, speechOutput } = settings;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ masterVolume, ttsVolume, speechOutput }));
    } catch (error) {
      // Storage can be blocked or full; settings then last until the page closes.
      console.warn('Could not save settings.', error);
    }
  }

  private read(): unknown {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    } catch (error) {
      console.warn('Could not read saved settings; using defaults.', error);
      return null;
    }
  }
}
