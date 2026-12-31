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

    await player.press('Enter', 'Enter');
    await player.wait(0.1);
    await expect(interrupting.locator('p').last()).toHaveText('Select a Game. RiverRun');
    await expect(queued.locator('p')).toHaveText('Run started');
    await player.expectSpeech([]);
  });

  test('takes over when the browser has no working voice', async ({ page }) => {
    // Headless Chromium has no voices, so the unmodified speech synthesis fails for real.
    await page.goto('/');
    await page.keyboard.press('Enter');

    await expect(page.locator('[aria-live] p').first()).toContainText('Play');
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[aria-live] p').last()).toHaveText('Settings');
  });

  test('is remembered after a reload', async ({ page }) => {
    const player = await Player.open(page);
    await player.start();
    await player.press('ArrowDown', 'Enter', 'ArrowUp', 'ArrowUp', 'Enter');
    await player.takeSpeech();

    await page.reload();
    await page.keyboard.press('Enter');
    await player.wait(0.1);

    await expect(page.locator('[aria-live=assertive] p')).toHaveText('Sound Arcade. Play');
    await player.expectSpeech([]);
  });
});
