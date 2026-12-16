import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { LOGIN_PASSWORD_PLACEHOLDER } from './hosted-staging-login';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test('zodiac registration journey with persistence after re-login', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const wake = await wakeHostedStagingApi(page.request);
  expect(wake.ready, 'staging API wake').toBeTruthy();

  const runId = `zod_${Date.now().toString(36).slice(-8)}`;
  const username = `qa_${runId}`;
  const email = `${username}@example.invalid`;
  const password = `Qa_${runId}_9x`;

  const register = await page.request.post(`${stagingApi}/api/auth/register`, {
    data: { username, email, password, dateOfBirth: '1990-11-15', displayName: 'Zodiac QA' },
    timeout: 120_000,
  });
  expect(register.status(), await register.text()).toBe(201);
  const regBody = await register.json();
  expect(regBody.user.zodiacSign).toBe('Scorpio');
  expect(regBody.user.faction).toBe('Neon Wraith');
  expect(regBody.user.factionAssignmentLocked).toBe(true);

  await page.goto('/');
  await page.evaluate(({ token, user }) => {
    localStorage.setItem('cdToken', token);
    localStorage.setItem('cdUser', JSON.stringify(user));
  }, { token: regBody.token, user: regBody.user });
  await page.goto('/feed');
  await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 60_000 });

  await page.goto('/factions/neon_wraith');
  await expect(page.getByTestId('faction-destination')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('faction-assignment-locked')).toBeVisible({ timeout: 20_000 });
  await page.screenshot({
    path: `docs/screenshots/onboarding-zodiac-${testInfo.project.name}.png`,
    fullPage: true,
  });

  await page.evaluate(() => {
    localStorage.removeItem('cdToken');
    localStorage.removeItem('cdUser');
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'LINK_IN' }).click();
  await page.getByPlaceholder(/email or username/i).fill(email);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 90_000 });

  const me = await page.request.get(`${stagingApi}/api/auth/me`, {
    headers: { Authorization: `Bearer ${regBody.token}` },
  });
  expect(me.ok()).toBeTruthy();
  const meBody = await me.json();
  expect(meBody.user.faction).toBe('Neon Wraith');
  expect(meBody.user.factionAssignmentLocked).toBe(true);
});