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

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

test('capture drip families, explore, feed, studio, and creator picker', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const suffix = testInfo.project.name;
  const shot = (name: string) => path.join(process.cwd(), OUT, `${name}-${suffix}.png`);

  await loginHostedStaging(page, email, password);

  await page.goto('/drip-gallery');
  await expect(page.getByText('Staging visual catalog')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: shot('drip-family-gallery-grid'), fullPage: true });
  for (const id of FAMILY_IDS) {
    const tile = page.getByTestId(`drip-family-tile-${id}`);
    await expect(tile).toBeVisible();
    await tile.screenshot({ path: shot(`family-${id}`) });
  }

  await page.goto('/explore');
  const exploreTile = page.getByTestId('drip-explore-tile').first();
  await expect(exploreTile).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: shot('explore-drip-grid') });
  await exploreTile.click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: shot('explore-content-open') });

  await page.goto('/feed');
  const dripShell = page.getByTestId('drip-media-shell').first();
  await expect(dripShell).toBeVisible({ timeout: 60_000 });
  await page.screenshot({ path: shot('feed-drip-invitation') });
  await page.getByText('Open transmission').first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: shot('feed-drip-revealed') });

  await page.goto('/feed');
  await page.getByRole('button', { name: 'CREATE', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CREATE POST' })).toBeVisible({ timeout: 30_000 });
  const picker = page.getByTestId('drip-style-picker');
  await expect(picker).toBeVisible({ timeout: 30_000 });
  await expect(picker.getByTestId('drip-style-locked-hex_weave')).toBeVisible();
  await expect(picker.getByTestId('drip-style-unlocked-memory_shards')).toBeVisible();
  await page.screenshot({ path: shot('creator-drip-picker'), fullPage: true });
  await picker.screenshot({ path: shot('creator-drip-picker-panel') });

  await page.keyboard.press('Escape');
  await page.goto('/profile');
  await page.getByRole('button', { name: /PROFILE STUDIO/i }).first().click();
  await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'rewards' }).click();
  await expect(page.getByTestId('theme-editor-drip-default')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: shot('theme-editor-drip-default'), fullPage: true });
});