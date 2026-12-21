import { test } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const outDir = path.join('docs/screenshots/personal-worlds');

test.beforeEach(async ({ page }) => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
  test.setTimeout(300_000);
  await loginHostedStaging(page, email, password);
});

test('capture personal world and examples mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/experience-preview/profile');
  await page.getByTestId('experience-preview-shell').waitFor({ timeout: 90_000 });
  await page.getByTestId('experience-preview-personal-world').waitFor({ timeout: 90_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(outDir, 'personal-world-mobile-hosted.png'), fullPage: true });

  await page.goto('/experience-preview/worlds');
  await page.getByTestId('experience-preview-shell').waitFor({ timeout: 60_000 });
  await page.getByTestId('experience-preview-worlds').waitFor({ timeout: 60_000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, 'example-worlds-mobile-hosted.png'), fullPage: true });

  await page.goto('/experience-preview/creator');
  await page.getByTestId('experience-preview-shell').waitFor({ timeout: 60_000 });
  await page.getByTestId('experience-preview-creator-studio').waitFor({ timeout: 60_000 });
  await page.screenshot({ path: path.join(outDir, 'creator-studio-mobile-hosted.png'), fullPage: true });
});