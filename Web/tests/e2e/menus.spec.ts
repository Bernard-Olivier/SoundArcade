import { expect, test } from '@playwright/test';
import { Player } from './player';

test('menus are announced and navigated by keyboard, wrapping at the ends', async ({ page }) => {
  const player = await Player.open(page);
  await player.start();

  await player.press('ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp');
  await player.expectSpeech(['Settings', 'Exit', 'Play', 'Exit']);

  await player.press('ArrowDown', 'Enter', 'ArrowDown', 'Escape');
  await player.expectSpeech(['Play', 'Select a Game', 'RiverRun', 'Back', 'Sound Arcade', 'Play']);
});

test('exiting returns to the start screen, from which the arcade starts again', async ({ page }) => {
  const player = await Player.open(page);
  await player.start();

  await player.press('Escape');

  await player.expectSpeech(['Sound Arcade closed. Press Enter to start again.']);
  await expect(page.getByRole('application')).toBeHidden();
  await player.start();
});

test('holding enter on exit does not start the arcade again', async ({ page }) => {
  const player = await Player.open(page);
  await player.start();
  await player.press('ArrowUp');
  await player.takeSpeech();

  await page.keyboard.down('Enter');
  await player.wait(0.05);
  await page.keyboard.down('Enter');

  await player.expectSpeech(['Sound Arcade closed. Press Enter to start again.']);
  await expect(page.getByRole('button', { name: 'Start' })).toBeFocused();
});

test('a failed start is reported and can be retried', async ({ page }) => {
  await page.addInitScript(() => {
    const { AudioContext } = window;
    // Fails the first time only.
    window.AudioContext = class {
      public constructor() {
        window.AudioContext = AudioContext;
        throw new Error('No audio device');
      }
    } as unknown as typeof AudioContext;
  });
  const player = await Player.open(page);

  await player.pressStart();
  await expect(page.getByRole('alert')).toContainText('could not start');

  await player.start();
  await expect(page.getByRole('alert')).toBeHidden();
});

test('the start button describes how to play', async ({ page }) => {
  await Player.open(page);

  await expect(page.getByRole('button', { name: 'Start' })).toHaveAccessibleDescription(/arrow keys.*Speech Output/);
});

test('settings are announced and survive a reload', async ({ page }) => {
  const player = await Player.open(page);
  await player.start();
  await player.press('ArrowDown', 'Enter');
  await player.expectSpeech(['Settings', 'Settings Menu', 'Game Volume, 100']);

  await player.press('ArrowLeft', 'ArrowLeft', 'ArrowDown', 'Enter');
  await player.expectSpeech([
    'Game Volume, 80',
    'Game Volume, 60',
    'Text to Speech Volume, 100',
    'Text to Speech Volume, 20',
  ]);

  await page.reload();
  await player.start();
  await player.press('ArrowDown', 'Enter', 'ArrowDown');
  await player.expectSpeech(['Settings', 'Settings Menu', 'Game Volume, 60', 'Text to Speech Volume, 20']);
});

test('returning to the game announces the current menu item', async ({ page }) => {
  const player = await Player.open(page);
  await player.start();
  await player.press('ArrowDown');
  await player.expectSpeech(['Settings']);

  await page.getByRole('application').blur();
  await page.getByRole('application').focus();

  await player.expectSpeech(['Sound Arcade', 'Settings']);
});

test.describe('screen reader output', () => {
  test('sends announcements to live regions instead of the game voice', async ({ page }) => {
    const player = await Player.open(page);
    const interrupting = page.locator('[aria-live=assertive]');
    const queued = page.locator('[aria-live=polite]');
    await player.start();
    await player.press('ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown');
    await player.takeSpeech();

    await player.press('Enter');
    await player.expectSpeech(['Speech Output, Screen Reader']);
    await expect(interrupting.locator('p').last()).toHaveText('Speech Output, Screen Reader');

    await player.press('Escape');
    await player.wait(0.1);
    await expect(interrupting.locator('p').last()).toHaveText('Sound Arcade. Play');

    await player.press('Enter');
    await player.wait(0.1);
    await expect(interrupting.locator('p').last()).toHaveText('Select a Game. RiverRun');
    await player.press('Enter');
    await player.wait(0.1);
    await expect(queued.locator('p')).toHaveText('Run started');
    await player.expectSpeech([]);
  });

  test('delivers only the text the game voice fails to speak', async ({ page }) => {
    const player = await Player.open(page);
    const announcements = page.locator('[aria-live] p');
    await player.start();
    await page.evaluate(() => {
      const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
      window.speechSynthesis.speak = (utterance) => {
        window.speechSynthesis.speak = speak;
        utterance.dispatchEvent(new SpeechSynthesisErrorEvent('error', { utterance, error: 'synthesis-failed' }));
      };
    });

    await player.press('ArrowDown');
    await player.wait(0.1);
    await expect(announcements).toHaveText('Settings');
    await player.expectSpeech([]);

    await player.press('ArrowDown');
    await player.expectSpeech(['Exit']);
  });

  test('is remembered after a reload', async ({ page }) => {
    const player = await Player.open(page);
    await player.start();
    await player.press('ArrowDown', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter');
    await player.takeSpeech();

    await page.reload();
    await player.pressStart();
    await player.wait(0.1);

    await expect(page.locator('[aria-live=assertive] p')).toHaveText('Sound Arcade. Play');
    await player.expectSpeech([]);
  });
});
