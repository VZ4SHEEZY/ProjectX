import { test, expect } from '@playwright/test';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test.beforeAll(async ({ request }) => {
  test.skip(!email || !password, 'Set STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD for hosted staging smoke');
  await request.get(`${stagingApi}/api/health`, { timeout: 120_000 });
});

test.beforeEach(() => {
  test.skip(!email || !password, 'Set STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD for hosted staging smoke');
});

function monitorConsole(page: import('@playwright/test').Page) {
  const failures: string[] = [];
  page.on('pageerror', (error) => failures.push(`runtime: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (/favicon|net::ERR_ABORTED|Failed to load resource/.test(text)) return;
    failures.push(`console: ${text}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 500) failures.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
  });
  return failures;
}

test('staging auth, feed, explore, factions, profile', async ({ page }) => {
  const failures = monitorConsole(page);
  await page.goto('/');
  await page.getByPlaceholder('email or username').fill(email);
  await page.getByPlaceholder('••••••••').fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(page.getByText('CYBER//DOPE', { exact: true }).first()).toBeVisible({ timeout: 90_000 });

  await page.goto('/feed');
  await expect(
    page
      .getByText('DISCOVERY CHANNEL')
      .or(page.locator('[data-testid="desktop-discovery-feed"]'))
      .or(page.locator('video'))
      .or(page.getByRole('button', { name: 'HOME' }))
      .or(page.getByText(/feed is empty/i))
      .first(),
  ).toBeVisible({ timeout: 30_000 });

  await page.goto('/explore');
  await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 20_000 });

  const standingsRes = await page.request.get(`${stagingApi}/api/factions/civilization/standings`);
  expect(standingsRes.ok()).toBeTruthy();
  const standings = await standingsRes.json();
  expect(standings.success).toBe(true);
  expect(standings.data.seasonPhase).toBe('preview');

  await page.goto('/factions');
  await expect(page.getByText('CyberDope Factions')).toBeVisible({ timeout: 20_000 });
  const standingsUi = page.getByTestId('faction-civilization-standings');
  if (await standingsUi.count()) await expect(standingsUi).toBeVisible({ timeout: 10_000 });

  await page.goto('/factions/neon_wraith');
  await expect(page.getByText(/Neon Wraith/i).first()).toBeVisible({ timeout: 20_000 });

  const username =
    process.env.STAGING_PROFILE_USERNAME ||
    (() => {
      try {
        const cert = JSON.parse(process.env.STAGING_CERT_JSON || '{}');
        return cert?.factionProfiles?.[0]?.username;
      } catch {
        return undefined;
      }
    })() ||
    'qa_review52_faction01';
  await page.goto(`/users/${username}`);
  await expect(page.getByTestId('profile-v2-modules').first()).toBeVisible({ timeout: 20_000 });

  expect(failures, failures.join('\n')).toEqual([]);
});

test('mobile nav reaches messages', async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes('mobile'), 'mobile-hosted only');
  const failures = monitorConsole(page);
  await page.goto('/');
  await page.getByPlaceholder('email or username').fill(email);
  await page.getByPlaceholder('••••••••').fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(page.getByText('CYBER//DOPE', { exact: true }).first()).toBeVisible({ timeout: 90_000 });
  await page.getByLabel('Open navigation').click();
  await page.getByRole('button', { name: 'MESSAGES' }).first().click();
  await expect(page.getByPlaceholder('Search users...').or(page.getByText(/No conversations/i)).first()).toBeVisible({
    timeout: 20_000,
  });
  expect(failures, failures.join('\n')).toEqual([]);
});