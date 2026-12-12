import { test, expect } from '@playwright/test';

test('loopback preview login targets /api/auth/login', async ({ page }) => {
  const responsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/auth/login'),
    { timeout: 20_000 },
  );
  await page.goto('/');
  await page.getByPlaceholder('email or username').fill('probe@example.invalid');
  await page.getByPlaceholder('••••••••').fill('wrong-password');
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(401);
});