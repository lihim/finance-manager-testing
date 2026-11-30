import { expect, test } from '@playwright/test';

test('the home page offers a demo', async ({ page }) => {
  await page.goto('/');

  const tryDemoButton = page.getByRole('button', { name: 'Try Demo' });
  await expect(tryDemoButton).toBeVisible();
});
