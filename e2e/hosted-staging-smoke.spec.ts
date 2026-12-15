import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { wakeHostedStagingApi } from './hosted-staging-wake';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test.beforeAll(async ({ request }) => {
  test.skip(!email || !password, 'Set STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD for hosted staging smoke');
  const wake = await wakeHostedStagingApi(request);
  test.skip(!wake.ready, 'Staging API not awake');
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
  await loginHostedStaging(page, email, password);

  await page.goto('/feed');
  await expect(
    page
      .getByText('DISCOVERY CHANNEL')
      .or(page.locator('[data-testid="desktop-discovery-feed"]'))
      .or(page.locator('video'))
      .or(page.getByRole('button', { name: 'HOME' }))
      .or(page.getByText(/feed is empty/i))
      .or(page.getByTestId('civilization-welcome-banner'))
      .or(page.getByTestId('feed-empty-state'))
      .first(),
  ).toBeVisible({ timeout: 30_000 });

  await page.goto('/explore');
  await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 20_000 });

  const seasonRes = await page.request.get(`${stagingApi}/api/factions/civilization/season`);
  expect(seasonRes.ok()).toBeTruthy();
  const seasonBody = await seasonRes.json();
  expect(seasonBody.success).toBe(true);
  expect(seasonBody.data.season.combatEnabled).toBe(false);
  expect(seasonBody.data.rulesVersion).toBeTruthy();
  expect(seasonBody.data.standings.seasonPhase).toBe('preview');

  await page.goto('/factions');
  await expect(page.getByText('CyberDope Factions')).toBeVisible({ timeout: 20_000 });
  const standingsUi = page.getByTestId('faction-civilization-standings');
  if (await standingsUi.count()) await expect(standingsUi).toBeVisible({ timeout: 10_000 });
  const calendarUi = page.getByTestId('faction-war-season-calendar');
  if (await calendarUi.count()) await expect(calendarUi).toBeVisible({ timeout: 10_000 });

  await page.goto('/factions/neon_wraith');
  await expect(page.getByText(/Neon Wraith/i).first()).toBeVisible({ timeout: 20_000 });
  const factionRes = await page.request.get(`${stagingApi}/api/factions/neon_wraith`);
  expect(factionRes.ok()).toBeTruthy();
  const factionBody = await factionRes.json();
  expect(factionBody.data.foundingLeader?.isAiActor).toBe(true);
  expect(factionBody.data.foundingLeader?.displayName).toMatch(/Synth Veil/i);
  const leaderUi = page.getByTestId('faction-founding-leader');
  if (await leaderUi.count()) await expect(leaderUi).toBeVisible({ timeout: 10_000 });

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
  await loginHostedStaging(page, email, password);
  await page.goto('/messages');
  await expect(
    page.getByPlaceholder('Search users...').or(page.getByText(/No conversations yet/i)).first(),
  ).toBeVisible({ timeout: 20_000 });
  expect(failures, failures.join('\n')).toEqual([]);
});