import './style.css';
import { ArcadeShell } from './application/arcade-shell';
import { RiverRunGame } from './games/river-run/river-run-game';
import { AnimationFrameLoop } from './infrastructure/animation-frame-loop';
import { WebAudio } from './infrastructure/audio/web-audio';
import { KeyboardInput } from './infrastructure/keyboard-input';
import { LocalStorageSettingsStore } from './infrastructure/local-storage-settings-store';
import { GameVoice } from './infrastructure/speech/game-voice';
import { ScreenReader } from './infrastructure/speech/screen-reader';
import { SwitchableTts } from './infrastructure/speech/switchable-tts';
import { ThreeRenderer } from './infrastructure/three-renderer';

const startScreen = findElement('start-screen', HTMLElement);
const startButton = findElement('start-button', HTMLButtonElement);
const gameElement = findElement('game', HTMLElement);

let shell: ArcadeShell | undefined;

startButton.addEventListener('click', () => {
  // Browsers only allow sound after a user gesture, so nothing is created before this point.
  shell ??= createShell();
  startScreen.hidden = true;
  gameElement.hidden = false;
  gameElement.focus();
  shell.start();
});

/** Composition root: wires the browser platform to the arcade. */
function createShell(): ArcadeShell {
  const overlay = findElement('overlay-canvas', HTMLCanvasElement).getContext('2d');

  if (overlay === null) {
    throw new Error('2D canvas is not supported.');
  }

  const audioContext = new AudioContext();
  const createdShell = new ArcadeShell(
    {
      audio: new WebAudio(audioContext),
      input: new KeyboardInput(gameElement),
      renderer: new ThreeRenderer(findElement('scene-canvas', HTMLCanvasElement), overlay),
      settingsStore: new LocalStorageSettingsStore(),
      tts: new SwitchableTts(
        'speechSynthesis' in window ? new GameVoice(window.speechSynthesis) : undefined,
        new ScreenReader(findElement('polite-speech', HTMLElement), findElement('assertive-speech', HTMLElement)),
      ),
    },
    new AnimationFrameLoop(),
    [new RiverRunGame()],
    () => {
      gameElement.hidden = true;
      startScreen.hidden = false;
      startButton.focus();
    },
  );

  // The game element loses focus when the player tabs away, switches tabs or leaves the window.
  gameElement.addEventListener('blur', () => {
    createdShell.suspend();
  });
  gameElement.addEventListener('focus', () => {
    // Some browsers interrupt audio while the page is in the background.
    void audioContext.resume();
    createdShell.resume();
  });

  return createdShell;
}

function findElement<T extends HTMLElement>(id: string, type: abstract new () => T): T {
  const element = document.getElementById(id);

  if (!(element instanceof type)) {
    throw new Error(`Element '${id}' is missing from the page.`);
  }

  return element;
}
