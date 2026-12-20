import { test } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const outDir = path.join('docs/screenshots/drip-organic');

test.beforeEach(async ({ page }) => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
  test.setTimeout(300_000);
  await loginHostedStaging(page, email, password);
});

test('capture lab and experience discover mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/experience-preview/drip-lab');
  await page.getByTestId('experience-preview-drip-lab').waitFor({ timeout: 90_000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(outDir, 'drip-lab-mobile-hosted.png'), fullPage: true });

  await page.goto('/experience-preview/discover');
  await page.getByTestId('experience-preview-discover').waitFor({ timeout: 90_000 });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(outDir, 'discover-organic-mobile-hosted.png'), fullPage: false });
});