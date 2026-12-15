import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_* required');
});

test.describe('Hosted staging visual baselines', () => {
  test('desktop shell snapshots', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.includes('mobile'), 'desktop baseline project only');
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/feed');
    await page.waitForTimeout(2000);
    await expect(page).toHaveScreenshot('feed-discover.png', { maxDiffPixelRatio: 0.04 });
    await page.goto('/explore');
    await page.waitForTimeout(2000);
    await expect(page).toHaveScreenshot('explore-grid.png', { maxDiffPixelRatio: 0.05 });
  });

  test('mobile shell snapshots', async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.includes('mobile'), 'mobile baseline project only');
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/feed');
    await page.waitForTimeout(2000);
    await expect(page).toHaveScreenshot('mobile-feed.png', { maxDiffPixelRatio: 0.05 });
  });
});