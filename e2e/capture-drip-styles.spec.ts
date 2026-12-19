import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const OUT = process.env.SCREENSHOT_MILESTONE_DIR || 'docs/screenshots/drips-2026-12-18';

const LABELS: Record<string, string> = {
  memory_shards: 'Memory Shards',
  vertical_bleed: 'Vertical Bleed',
  signal_rings: 'Signal Rings',
  circuit_lattice: 'Circuit Lattice',
  arc_burst: 'Arc Burst',
  void_blobs: 'Void Blobs',
  hex_weave: 'Hex Weave',
  drip_cascade: 'Drip Cascade',
};

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

test('capture drip families, explore, and feed reveal', async ({ page }) => {
  test.setTimeout(300_000);
  await loginHostedStaging(page, email, password);

  await page.goto('/explore');
  await page.waitForTimeout(2000);
  const exploreTile = page.getByTestId('drip-explore-tile').first();
  if (await exploreTile.isVisible().catch(() => false)) {
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'explore-drip-grid.png') });
    await exploreTile.click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'explore-drip-revealed.png') });
  }

  await page.goto('/feed');
  await page.waitForTimeout(1500);
  if (await page.getByTestId('drip-media-shell').first().isVisible().catch(() => false)) {
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'feed-drip-invitation.png') });
    await page.getByText('Open transmission').first().click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(process.cwd(), OUT, 'feed-drip-revealed.png') });
  }

  await page.goto('/feed');
  await page.getByRole('button', { name: 'CREATE POST' }).click();
  const picker = page.getByTestId('drip-style-picker');
  await expect(picker).toBeVisible({ timeout: 60_000 });
  for (const [id, label] of Object.entries(LABELS)) {
    const btn = picker.getByRole('button', { name: label });
    if (await btn.isEnabled().catch(() => false)) {
      await btn.click();
    }
    await page.waitForTimeout(250);
    await picker.screenshot({ path: path.join(process.cwd(), OUT, `family-${id}.png`) });
  }
  await page.screenshot({ path: path.join(process.cwd(), OUT, 'creator-drip-picker.png') });
});