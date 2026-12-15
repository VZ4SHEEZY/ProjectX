import { test } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

test('capture UX screenshots on hosted staging', async ({ page }) => {
  const out = path.join(process.cwd(), 'docs/screenshots/ux-2026-12-14');
  await loginHostedStaging(page, email, password);
  await page.goto('/feed');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '01-feed-welcome.png'), fullPage: false });
  await page.goto('/factions/neon_wraith');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '02-faction-founding-leader.png'), fullPage: false });
  await page.goto('/explore');
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(out, '03-explore.png'), fullPage: false });
});