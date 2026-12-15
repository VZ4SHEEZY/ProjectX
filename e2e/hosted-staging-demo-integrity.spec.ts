import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';
const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

test.beforeAll(async ({ request }) => {
  test.skip(!email || !password, 'STAGING_LOGIN_* required');
  const wake = await wakeHostedStagingApi(request);
  test.skip(!wake.ready, 'Staging API not awake');
});

test.describe('Staging demonstration integrity', () => {
  test('discover feed includes playable demo videos when dataset is present', async ({ request }) => {
    test.setTimeout(120_000);
    const login = await request.post(`${stagingApi}/api/auth/login`, {
      data: { email, password },
      timeout: 90_000,
    });
    expect(login.ok()).toBeTruthy();
    const token = (await login.json()).token as string;
    const feed = await request.get(`${stagingApi}/api/posts/feed/foryou?page=1&limit=30`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(feed.ok()).toBeTruthy();
    const posts = (await feed.json()).data || [];
    const videos = posts.filter((p: { type?: string; mediaUrl?: string }) =>
      p.type === 'video' && /gtv-videos-bucket\/sample\//.test(p.mediaUrl || ''),
    );
    expect(posts.length).toBeGreaterThan(0);
    expect(videos.length).toBeGreaterThanOrEqual(4);
  });

  test('explore grid loads with creator imagery', async ({ page }) => {
    test.setTimeout(180_000);
    const { loginHostedStaging } = await import('./hosted-staging-login');
    await loginHostedStaging(page, email, password);
    await page.goto('/explore');
    await expect(page.getByTestId('explore-civilization-feed').or(page.locator('main')).first()).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('img').first()).toBeVisible({ timeout: 60_000 });
  });
});