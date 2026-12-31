import type { IAudio } from '../../abstractions/audio';
import type { AppSettings, ISettingsStore } from '../../abstractions/settings-store';
import { SpeechOutput, type ITts } from '../../abstractions/tts';
import { ControlItem, type ControlOption } from '../../domain/models/control-item';
import type { MenuItem } from '../../domain/models/menu-item';
import type { Theme } from '../../domain/theme';
import { MenuText } from './menu-text';

const PERCENT_SCALE = 100;
const VOLUME_OPTIONS: readonly ControlOption<number>[] = [0.2, 0.4, 0.6, 0.8, 1].map((value) => ({
  value,
  label: String(Math.round(value * PERCENT_SCALE)),
}));
const SPEECH_OUTPUT_OPTIONS: readonly ControlOption<SpeechOutput>[] = [
  { value: SpeechOutput.GameVoice, label: MenuText.GameVoiceLabel },
  { value: SpeechOutput.ScreenReader, label: MenuText.ScreenReaderLabel },
];

/** Creates the controls that change, announce and save the player's settings. */
export function createSettingsControls(
  theme: Theme,
  settings: AppSettings,
  settingsStore: ISettingsStore,
  audio: IAudio,
  tts: ITts,
): readonly MenuItem[] {
  // Saved on every change, because a browser tab can be closed at any moment.
  const save = (): void => {
    settingsStore.save(settings);
  };

  const masterVolume = new ControlItem(
    theme,
    MenuText.MasterVolumeLabel,
    VOLUME_OPTIONS,
    nearestVolume(settings.masterVolume),
    (volume) => {
      settings.setMasterVolume(volume);
      save();
      audio.setMasterVolume(volume);
      tts.stop();
      tts.speakAsync(masterVolume.spokenText);
    },
  );

  const ttsVolume = new ControlItem(
    theme,
    MenuText.TtsVolumeLabel,
    VOLUME_OPTIONS,
    nearestVolume(settings.ttsVolume),
    (volume) => {
      settings.setTtsVolume(volume);
      save();
      tts.stop();
      tts.setVolume(volume);
      tts.speakAsync(ttsVolume.spokenText);
    },
  );

  const speechOutput = new ControlItem(
    theme,
    MenuText.SpeechOutputLabel,
    SPEECH_OUTPUT_OPTIONS,
    settings.speechOutput,
    (output) => {
      settings.setSpeechOutput(output);
      save();
      tts.stop();
      // Announced on the old and the new output, so a player without a working
      // screen reader still hears what they chose and can change it back.
      tts.speakAsync(speechOutput.spokenText);
      tts.setOutput(output);
      tts.speakAsync(speechOutput.spokenText);
    },
  );

  return [masterVolume, ttsVolume, speechOutput];
}

/** Saved volumes can fall between the levels offered by the menu. */
function nearestVolume(volume: number): number {
  return VOLUME_OPTIONS.map((option) => option.value).reduce((nearest, candidate) =>
    Math.abs(candidate - volume) < Math.abs(nearest - volume) ? candidate : nearest,
  );
}
