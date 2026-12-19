import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const OUT = process.env.SCREENSHOT_MILESTONE_DIR || 'docs/screenshots/drips-2026-12-18';

const FAMILY_IDS = [
  'memory_shards',
  'vertical_bleed',
  'signal_rings',
  'circuit_lattice',
  'arc_burst',
  'void_blobs',
  'hex_weave',
  'drip_cascade',
] as const;

test.beforeEach(async ({ page }) => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
  test.setTimeout(300_000);
  await loginHostedStaging(page, email, password);
});

function shotPath(testInfo: { project: { name: string } }, name: string) {
  return path.join(process.cwd(), OUT, `${name}-${testInfo.project.name}.png`);
}

test('drip gallery families', async ({ page }, testInfo) => {
  await page.goto('/drip-gallery');
  await expect(page.getByText('Staging visual catalog')).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: shotPath(testInfo, 'drip-family-gallery-grid'), fullPage: true });
  for (const id of FAMILY_IDS) {
    await page.getByTestId(`drip-family-tile-${id}`).screenshot({ path: shotPath(testInfo, `family-${id}`) });
  }
});

test('explore single-tap reveal and open', async ({ page }, testInfo) => {
  await page.goto('/explore');
  const exploreTile = page.getByTestId('drip-explore-tile').first();
  await expect(exploreTile).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: shotPath(testInfo, 'explore-drip-grid') });
  await exploreTile.click();
  await page.waitForTimeout(650);
  await page.screenshot({ path: shotPath(testInfo, 'explore-content-open') });
});

test('discover feed drip reveal', async ({ page }, testInfo) => {
  await page.goto('/feed');
  const refresh = page.getByRole('button', { name: /REFRESH/i });
  if (await refresh.isVisible().catch(() => false)) {
    await refresh.click();
  }
  await expect(
    page
      .getByTestId('desktop-discovery-feed')
      .or(page.locator('video'))
      .or(page.getByTestId('feed-empty-state'))
      .first(),
  ).toBeVisible({ timeout: 90_000 });
  test.skip(await page.getByTestId('feed-empty-state').isVisible().catch(() => false), 'No playable feed items on staging');
  const dripShell = page.getByTestId('drip-media-shell').first();
  await expect(dripShell).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: shotPath(testInfo, 'feed-drip-invitation') });
  await page.getByText('Open transmission').first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shotPath(testInfo, 'feed-drip-revealed') });
});

test('creator picker and profile studio default drip', async ({ page }, testInfo) => {
  await page.goto('/feed');
  await page.getByRole('button', { name: 'CREATE', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CREATE POST' })).toBeVisible({ timeout: 30_000 });
  const picker = page.getByTestId('drip-style-picker');
  await expect(picker).toBeVisible({ timeout: 30_000 });
  await expect(picker.getByTestId('drip-style-locked-hex_weave')).toBeVisible();
  await expect(picker.getByTestId('drip-style-unlocked-memory_shards')).toBeVisible();
  await page.screenshot({ path: shotPath(testInfo, 'creator-drip-picker'), fullPage: true });
  await picker.screenshot({ path: shotPath(testInfo, 'creator-drip-picker-panel') });
  await page.keyboard.press('Escape');
  await page.goto('/profile');
  await page.getByRole('button', { name: /PROFILE STUDIO/i }).first().click();
  await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'rewards' }).click();
  await expect(page.getByTestId('theme-editor-drip-default')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: shotPath(testInfo, 'theme-editor-drip-default'), fullPage: true });
});