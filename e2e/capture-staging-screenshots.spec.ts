import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

const MILESTONE_DIR = process.env.SCREENSHOT_MILESTONE_DIR || 'docs/screenshots/identity-customization-2026-12-15';

function shot(file: string) {
  return path.join(process.cwd(), MILESTONE_DIR, file);
}

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

async function settle(page: import('@playwright/test').Page, ms = 1500) {
  await page.waitForTimeout(ms);
}

test('capture UX milestone gallery on hosted staging', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const tag = testInfo.project.name.startsWith('mobile') ? 'mobile' : 'desktop';
  const prefix = `${tag}-`;

  await loginHostedStaging(page, email, password);

  await page.goto('/feed');
  await settle(page);
  await page.screenshot({ path: shot(`${prefix}01-feed.png`), fullPage: false });

  const welcome = page.getByTestId('civilization-welcome-banner');
  if (await welcome.isVisible().catch(() => false)) {
    await page.screenshot({ path: shot(`${prefix}02-feed-welcome.png`), fullPage: false });
  }

  await page.goto('/explore');
  await settle(page, 2000);
  await page.screenshot({ path: shot(`${prefix}03-explore.png`), fullPage: false });

  await page.goto('/factions');
  await settle(page, 2000);
  await page.screenshot({ path: shot(`${prefix}04-factions-directory.png`), fullPage: false });
  const compare = page.getByTestId('faction-compare-strip');
  if (await compare.isVisible().catch(() => false)) {
    await compare.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot(`${prefix}04b-faction-compare.png`), fullPage: false });
  }

  await page.goto('/factions/neon_wraith');
  await settle(page, 2000);
  await page.screenshot({ path: shot(`${prefix}05-faction-detail.png`), fullPage: false });
  const memory = page.getByTestId('founding-leader-memory-timeline');
  if (await memory.isVisible().catch(() => false)) {
    await memory.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot(`${prefix}05b-faction-leader-memory.png`), fullPage: false });
  }
  const benefits = page.getByTestId('faction-membership-benefits');
  if (await benefits.isVisible().catch(() => false)) {
    await benefits.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot(`${prefix}05c-faction-membership.png`), fullPage: false });
  }

  await page.goto('/profile');
  await settle(page, 2000);
  await page.screenshot({ path: shot(`${prefix}06-profile-progression.png`), fullPage: false });
  await page.getByTestId('open-profile-studio').or(page.getByRole('button', { name: /open profile studio/i })).first().click().catch(() => undefined);
  const studio = page.getByTestId('profile-v2-studio');
  if (await studio.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'rewards' }).click();
    await settle(page, 800);
    await page.screenshot({ path: shot(`${prefix}06c-profile-studio-rewards.png`), fullPage: false });
    await page.getByRole('button', { name: 'Close' }).click().catch(() => page.keyboard.press('Escape'));
  }
  const ledger = page.getByTestId('participation-ledger-panel');
  if (await ledger.isVisible().catch(() => false)) {
    await ledger.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shot(`${prefix}06b-profile-participation-ledger.png`), fullPage: false });
  }

  await wakeHostedStagingApi(page.request);
  await page.goto('/outrider', { waitUntil: 'domcontentloaded', timeout: 90_000 });
  const outriderReady = page.getByTestId('outrider-glass-ready');
  try {
    await expect(outriderReady).toBeVisible({ timeout: 120_000 });
  } catch {
    await wakeHostedStagingApi(page.request);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(outriderReady).toBeVisible({ timeout: 120_000 });
  }
  await settle(page, 1500);
  await page.screenshot({ path: shot(`${prefix}07-outrider.png`), fullPage: false });

  await page.goto('/messages');
  await settle(page);
  await page.screenshot({ path: shot(`${prefix}08-messages.png`), fullPage: false });
});