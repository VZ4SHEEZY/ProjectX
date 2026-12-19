import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test('disposable account earns first participation signal on staging', async ({ page }, testInfo) => {
  test.setTimeout(240_000);
  const wake = await wakeHostedStagingApi(page.request);
  expect(wake.ready).toBeTruthy();

  const runId = `qa_part_${Date.now().toString(36).slice(-8)}`;
  const register = await page.request.post(`${stagingApi}/api/auth/register`, {
    data: {
      username: runId,
      email: `${runId}@example.invalid`,
      password: `Qa_${runId}_9x`,
      independent: true,
    },
    timeout: 120_000,
  });
  expect(register.status()).toBe(201);
  const { token, user } = await register.json();
  const auth = { Authorization: `Bearer ${token}` };

  const post = await page.request.post(`${stagingApi}/api/posts`, {
    headers: auth,
    data: {
      content: `Staging participation ${runId}`,
      type: 'text',
      tags: ['qa_automation', 'qa_participation'],
    },
  });
  expect(post.status()).toBe(201);

  const ledger = await page.request.get(`${stagingApi}/api/progression/me/participation`, { headers: auth });
  expect(ledger.ok()).toBeTruthy();
  const ledgerBody = await ledger.json();
  expect(ledgerBody.data.recognition.firstSignalEarned).toBe(true);

  await page.goto('/');
  await page.evaluate(({ token, user }) => {
    localStorage.setItem('cdToken', token);
    localStorage.setItem('cdUser', JSON.stringify(user));
  }, { token, user });
  await page.goto('/profile');
  await expect(page.getByTestId('first-participation-signal')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({
    path: `docs/screenshots/rewards-first-signal-${testInfo.project.name}.png`,
    fullPage: true,
  });
});