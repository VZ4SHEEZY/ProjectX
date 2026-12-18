import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { loginHostedStaging } from './hosted-staging-login';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test.describe('Hosted feed user-visible load time', () => {
  test('Discover feed reaches content within warm budget', async ({ page }) => {
    test.setTimeout(180_000);
    const wake = await wakeHostedStagingApi(page.request);
    expect(wake.ready).toBeTruthy();
    const email = process.env.STAGING_LOGIN_EMAIL;
    const password = process.env.STAGING_LOGIN_PASSWORD;
    test.skip(!email || !password, 'STAGING_LOGIN_* required (run via npm run test:e2e:hosted-staging)');
    await loginHostedStaging(page, email!, password!);

    const t0 = Date.now();
    await page.goto('/feed');
    const surface = page
      .getByTestId('desktop-discovery-feed')
      .or(page.locator('video'))
      .or(page.getByTestId('feed-empty-state'))
      .first();
    await expect(surface).toBeVisible({ timeout: 90_000 });
    const visibleMs = Date.now() - t0;

    const feedProbe = await page.request.get(`${stagingApi}/api/posts/feed/foryou?page=1&limit=20`, {
      headers: { authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('cdToken'))}` },
    });
    const apiMs = Number(feedProbe.headers()['x-response-time-ms'] || 0);

    test.info().attach('feed-ux-timing', {
      body: JSON.stringify({ visibleMs, apiStatus: feedProbe.status(), apiMs }, null, 2),
      contentType: 'application/json',
    });

    expect(visibleMs).toBeLessThan(12_000);
    if (feedProbe.ok()) {
      const samples: number[] = [];
      for (let i = 0; i < 3; i += 1) {
        const start = Date.now();
        await page.request.get(`${stagingApi}/api/posts/feed/foryou?page=1&limit=20`, {
          headers: { authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('cdToken'))}` },
        });
        samples.push(Date.now() - start);
      }
      const median = samples.sort((a, b) => a - b)[1];
      expect(median).toBeLessThan(4_000);
    }
  });
});