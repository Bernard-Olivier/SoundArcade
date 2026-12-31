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

const startError = findElement('start-error', HTMLElement);
const START_ERROR_TEXT = 'Sound Arcade could not start. Reload the page, or try another browser.';

let shell: ArcadeShell | undefined;

startButton.addEventListener('click', () => {
  startError.textContent = '';

  try {
    // Browsers only allow sound after a user gesture, so nothing is created before this point.
    shell ??= createShell();
    startScreen.hidden = true;
    gameElement.hidden = false;
    gameElement.focus();
    shell.start();
  } catch (error) {
    console.error(error);
    showStartScreen();
    startError.textContent = START_ERROR_TEXT;
  }
});
startButton.addEventListener('keydown', (event) => {
  // Still holding Enter from choosing Exit must not start the arcade again.
  if (event.repeat && event.key === 'Enter') {
    event.preventDefault();
  }
});
startButton.disabled = false;
startButton.focus();

function showStartScreen(): void {
  gameElement.hidden = true;
  startScreen.hidden = false;
  startButton.focus();
}

/** Composition root: wires the browser platform to the arcade. */
function createShell(): ArcadeShell {
  const overlay = findElement('overlay-canvas', HTMLCanvasElement).getContext('2d');

  if (overlay === null) {
    throw new Error('2D canvas is not supported.');
  }

  const audioContext = new AudioContext();
  const screenReader = new ScreenReader(
    findElement('polite-speech', HTMLElement),
    findElement('assertive-speech', HTMLElement),
  );
  // Text the game voice fails to speak still reaches the player. The voice is tried again next time.
  const gameVoice =
    'speechSynthesis' in window
      ? new GameVoice(window.speechSynthesis, (text) => {
          screenReader.speak(text);
        })
      : undefined;
  const createdShell = new ArcadeShell(
    {
      audio: new WebAudio(audioContext),
      input: new KeyboardInput(gameElement),
      renderer: new ThreeRenderer(findElement('scene-canvas', HTMLCanvasElement), overlay),
      settingsStore: new LocalStorageSettingsStore(),
      tts: new SwitchableTts(gameVoice, screenReader),
    },
    new AnimationFrameLoop(),
    [new RiverRunGame()],
    showStartScreen,
  );

  // The game element loses focus when the player tabs away, switches tabs or leaves the window.
  gameElement.addEventListener('blur', () => {
    createdShell.suspend();
  });
  // Browsers can interrupt audio, for example during a call. Any key press brings it back.
  gameElement.addEventListener('keydown', () => {
    void audioContext.resume();
  });
  gameElement.addEventListener('focus', returnToGame);
  // A screen lock or covered window can hide the page without moving focus.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      createdShell.suspend();
    } else if (document.hasFocus() && document.activeElement === gameElement) {
      returnToGame();
    }
  });

  function returnToGame(): void {
    void audioContext.resume();
    createdShell.resume();
  }

  return createdShell;
}

function findElement<T extends HTMLElement>(id: string, type: abstract new () => T): T {
  const element = document.getElementById(id);

  if (!(element instanceof type)) {
    throw new Error(`Element '${id}' is missing from the page.`);
  }

  return element;
}
