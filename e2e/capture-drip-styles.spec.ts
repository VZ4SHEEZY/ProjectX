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

test('capture drip families, explore, and feed reveal', async ({ page }) => {
  test.setTimeout(300_000);
  await loginHostedStaging(page, email, password);

  await page.goto('/drip-gallery');
  await page.waitForTimeout(1500);
  await expect(page.getByText('Staging visual catalog')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: path.join(process.cwd(), OUT, 'drip-family-gallery-grid.png'), fullPage: true });
  for (const id of FAMILY_IDS) {
    const tile = page.getByTestId(`drip-family-tile-${id}`);
    await expect(tile).toBeVisible();
    await tile.screenshot({ path: path.join(process.cwd(), OUT, `family-${id}.png`) });
  }

  await page.goto('/explore');
  await page.waitForTimeout(3000);
  const exploreTile = page.getByTestId('drip-explore-tile').first();
  if (await exploreTile.isVisible({ timeout: 45_000 }).catch(() => false)) {
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'explore-drip-grid.png') });
    await exploreTile.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'explore-drip-revealed.png') });
    await exploreTile.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'explore-content-open.png') });
  }

  await page.goto('/feed');
  await page.waitForTimeout(2500);
  const dripShell = page.getByTestId('drip-media-shell').first();
  if (await dripShell.isVisible({ timeout: 45_000 }).catch(() => false)) {
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'feed-drip-invitation.png') });
    await page.getByText('Open transmission').first().click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'feed-drip-revealed.png') });
  }

  await page.goto('/feed');
  await page.getByRole('button', { name: 'CREATE', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CREATE POST' })).toBeVisible({ timeout: 30_000 });
  const picker = page.getByTestId('drip-style-picker');
  await expect(picker).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: path.join(process.cwd(), OUT, 'creator-drip-picker.png'), fullPage: true });
  await picker.screenshot({ path: path.join(process.cwd(), OUT, 'creator-drip-picker-panel.png') });
});