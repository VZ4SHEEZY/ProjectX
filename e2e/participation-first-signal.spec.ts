import { test, expect, runtime } from './fixtures';

test('new account queues first participation signal by publishing a post', async ({ monitoredPage: page, request }, testInfo) => {
  const data = await runtime();
  const suffix = `${data.runId}ps${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  const reg = await request.post(`${data.apiURL}/auth/register`, {
    data: {
      username: `signal_${suffix}`,
      email: `signal_${suffix}@example.invalid`,
      password: 'ephemeral-password',
      independent: true,
    },
  });
  expect(reg.status()).toBe(201);
  const { token, user } = await reg.json();
  const auth = { Authorization: `Bearer ${token}` };

  const postRes = await request.post(`${data.apiURL}/posts`, {
    headers: auth,
    data: { content: `Participation regression ${suffix}`, type: 'text', visibility: 'public' },
  });
  expect(postRes.status()).toBe(201);

  const ledger = await request.get(`${data.apiURL}/progression/me/participation`, { headers: auth });
  expect(ledger.ok()).toBeTruthy();
  const body = await ledger.json();
  expect(body.data.counts.pending + body.data.counts.processed).toBeGreaterThanOrEqual(1);
  expect(body.data.recognition?.firstSignalEarned).toBe(true);
  expect(body.data.recentActivity.some((row: { label: string }) => /creation/i.test(row.label))).toBeTruthy();

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem('cdToken', token);
    localStorage.setItem('cdUser', JSON.stringify(user));
  }, { token, user });
  await page.goto('/profile');
  await expect(page.getByTestId('participation-recognition-path')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('first-participation-signal')).toBeVisible();
  const studioOpen = page.getByTestId('open-profile-studio').or(page.getByRole('button', { name: /profile studio/i }));
  await studioOpen.first().scrollIntoViewIfNeeded();
  await studioOpen.first().click();
  await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: /^rewards$/i }).click();
  await expect(page.getByTestId('theme-editor-rewards')).toBeVisible({ timeout: 25_000 });
  await expect(page.getByTestId('reward-option-locked-signal_mark')).toBeVisible();
});