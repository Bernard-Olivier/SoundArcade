import { expect, test } from '@playwright/test';
import { Player, type HeardSound } from './player';

const APPROACH_CUE_SECONDS = 0.15;

/** Fixed random values: the lane every object spawns on. All of them are obstacles. */
const LEFT_LANE = 0;
const CENTER_LANE = 0.5;

function approachCues(sounds: HeardSound[]): HeardSound[] {
  return sounds.filter((sound) => Math.abs(sound.duration - APPROACH_CUE_SECONDS) < 0.001);
}

test('without any graphics, a player who never moves hears each obstacle approach, then hits, game over and restart', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE, withoutGraphics: true });
  await player.startRun();

  await player.wait(45);

  const speech = await player.takeSpeech();
  expect(speech.pop()).toBe('Restart');
  expect(speech.slice(0, -1)).toEqual(['Hit. 2 lives left', 'Hit. 1 lives left', 'Hit. 0 lives left']);
  expect(speech.at(-1)).toMatch(/^Game over\. Final score \d+$/);
  const cues = approachCues(await player.takeSounds());
  expect(cues.length).toBeGreaterThan(10);
  expect(cues.every((cue) => cue.left === cue.right)).toBe(true);
  expect(Math.max(...cues.map((cue) => cue.left))).toBeGreaterThan((cues[0]?.left ?? 0) * 5);
  expect(Math.max(...cues.map((cue) => cue.pitch))).toBeGreaterThan(1);

  await player.press('Enter');
  await player.expectSpeech(['Run started']);
});

test('escape leaves a finished run for the main menu', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE, withoutGraphics: true });
  await player.startRun();
  await player.wait(45);
  expect((await player.takeSpeech()).at(-1)).toBe('Restart');

  await player.press('Escape');
  await player.expectSpeech(['Sound Arcade', 'Play']);
});

test('obstacles are heard on the side they are on, and changing lanes centers them', async ({ page }) => {
  const player = await Player.open(page, { random: LEFT_LANE, withoutGraphics: true });
  await player.startRun();
  await player.wait(18);

  const heardFromCenter = approachCues(await player.takeSounds());
  expect(heardFromCenter.length).toBeGreaterThan(0);
  expect(heardFromCenter.every((cue) => cue.left > 0 && cue.right === 0)).toBe(true);

  await player.press('ArrowLeft');
  const [laneChange] = (await player.takeSounds()).filter((sound) => sound.duration < 0.1);
  expect(laneChange?.left).toBeGreaterThan(0);
  expect(laneChange?.right).toBe(0);
  await player.wait(1);
  const heardFromLeft = approachCues(await player.takeSounds());
  expect(heardFromLeft.length).toBeGreaterThan(0);
  expect(heardFromLeft.every((cue) => cue.left === cue.right)).toBe(true);
});

test('escape pauses the run in silence and resumes it', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE, withoutGraphics: true });
  await player.startRun();
  await player.wait(15);

  await player.press('Escape');
  await player.expectSpeech(['Pause Menu', 'Resume']);
  await player.takeSounds();
  await player.wait(20);
  expect(await player.takeSounds()).toEqual([]);

  await player.press('Enter');
  await player.expectSpeech(['Resumed']);
  await player.wait(2);
  expect((await player.takeSounds()).length).toBeGreaterThan(0);
});

test('leaving the game pauses the run, and returning says so', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE, withoutGraphics: true });
  await player.startRun();

  await page.keyboard.press('Tab');
  await player.expectSpeech(['Pause Menu', 'Resume']);

  await page.getByRole('application').focus();
  await player.expectSpeech(['Pause Menu', 'Resume']);

  await player.press('ArrowDown', 'Enter');
  await player.expectSpeech(['Main Menu', 'Sound Arcade', 'Play']);
});

test('hiding the page without moving focus also pauses the run', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE });
  await player.startRun();
  const setHidden = (hidden: boolean): Promise<void> =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);

  await setHidden(true);
  await player.expectSpeech(['Pause Menu', 'Resume']);

  // Uncovered while another window still has focus: the player is not back yet.
  await page.evaluate(() => {
    document.hasFocus = () => false;
  });
  await setHidden(false);
  await player.expectSpeech([]);

  await page.evaluate(() => {
    document.hasFocus = () => true;
  });
  await setHidden(false);
  await player.expectSpeech(['Pause Menu', 'Resume']);
});

test('the recorded river sound loads', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  const player = await Player.open(page);
  const response = page.waitForResponse(/river-noise.*\.mp3$/);
  await player.startRun();
  expect((await response).ok()).toBe(true);

  await expect(async () => {
    await player.wait(2);
    expect((await player.takeSounds()).some((sound) => sound.duration > 1)).toBe(true);
  }).toPass();
  expect(errors).toEqual([]);
});

test('the run is drawn in 3D', async ({ page }) => {
  const player = await Player.open(page, { random: CENTER_LANE });
  await player.startRun();
  await player.wait(1);

  // Only the 3D scene is left visible, so without it the screenshot would hold almost no colors.
  await page.locator('#overlay-canvas').evaluate((overlay) => {
    overlay.style.visibility = 'hidden';
  });
  const screenshot = await page.getByRole('application').screenshot();
  const colorCount = await page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
    const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
    context?.drawImage(image, 0, 0);
    const pixels = context?.getImageData(0, 0, image.width, image.height).data ?? [];
    return new Set(new Uint32Array(new Uint8ClampedArray(pixels).buffer)).size;
  }, screenshot.toString('base64'));
  expect(colorCount).toBeGreaterThan(50);
});
