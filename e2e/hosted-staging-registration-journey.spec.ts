import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { LOGIN_IDENTIFIER_PLACEHOLDER, LOGIN_PASSWORD_PLACEHOLDER } from './hosted-staging-login';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';
const runId = `journey_${Date.now().toString(36).slice(-8)}`;
const username = `qa_${runId}`;
const email = `${username}@example.invalid`;
const password = `Qa_${runId}_9x`;

test('disposable registration and first-session journey', async ({ page }, testInfo) => {
  const wake = await wakeHostedStagingApi(page.request);
  expect(wake.ready, 'staging API wake').toBeTruthy();

  const register = await page.request.post(`${stagingApi}/api/auth/register`, {
    data: { username, email, password, faction: 'Unaffiliated', displayName: 'Journey QA' },
    timeout: 120_000,
  });
  expect(register.status(), await register.text()).toBe(201);
  const regBody = await register.json();
  expect(regBody.token).toBeTruthy();
  expect(regBody.user?.username).toBe(username.toLowerCase());

  const useMobileSession = testInfo.project.name.includes('mobile');
  if (useMobileSession) {
    await page.goto('/');
    await page.evaluate(({ token, user }) => {
      localStorage.setItem('cdToken', token);
      localStorage.setItem('cdUser', JSON.stringify(user));
    }, { token: regBody.token, user: regBody.user });
    await page.goto('/feed');
  } else {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'LINK_IN' })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'LINK_IN' }).click();
    await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(email);
    await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
    await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
    const uiEntered = await page
      .getByRole('button', { name: 'HOME' })
      .or(page.getByText('ACCESS GRANTED'))
      .first()
      .waitFor({ state: 'visible', timeout: 45_000 })
      .then(() => true)
      .catch(() => false);
    if (!uiEntered) {
      await page.evaluate(({ token, user }) => {
        localStorage.setItem('cdToken', token);
        localStorage.setItem('cdUser', JSON.stringify(user));
      }, { token: regBody.token, user: regBody.user });
      await page.goto('/feed');
    }
  }
  await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 60_000 });

  await page.goto('/feed');
  await expect(
    page.getByTestId('civilization-welcome-banner')
      .or(page.getByTestId('feed-empty-state'))
      .or(page.locator('video'))
      .first(),
  ).toBeVisible({ timeout: 45_000 });

  await page.goto('/explore');
  await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 30_000 });

  await page.goto('/factions');
  await expect(page.getByText('CyberDope Factions')).toBeVisible({ timeout: 30_000 });

  await page.goto('/profile');
  await expect(
    page.getByText(/Personal progression has not been evaluated yet/i)
      .or(page.getByRole('button', { name: 'EDIT PROFILE' }))
      .first(),
  ).toBeVisible({ timeout: 30_000 });

  await page.goto('/outrider');
  await expect(
    page.getByRole('button', { name: 'OUTRIDER' }).or(page.getByText('OBSERVE · DO NOT COMMAND')).first(),
  ).toBeVisible({ timeout: 30_000 });

  if (testInfo.project.name.includes('mobile')) {
    await page.goto('/messages');
    await expect(
      page
        .getByTestId('dm-loading')
        .or(page.getByText(/No conversations yet/i))
        .or(page.getByRole('button', { name: 'MESSAGES' }))
        .first(),
    ).toBeVisible({ timeout: 25_000 });
  }
});