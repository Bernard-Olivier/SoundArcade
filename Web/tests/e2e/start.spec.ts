import { expect, test } from '@playwright/test';

test('the page loads with an accessible heading', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Sound Arcade' })).toBeVisible();
});
