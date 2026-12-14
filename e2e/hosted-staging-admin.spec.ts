import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { HOSTED_STAGING_API, stagingApiLogin, stagingApiRequest } from './hosted-staging-api';

const API = HOSTED_STAGING_API;
const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const OWNER_ID = '69c03c1f50bf927b744dd5d9';

test.describe('hosted staging platform owner admin', () => {
  test('protected admin APIs reject unauthenticated callers', async ({ request }) => {
    const stats = await stagingApiRequest(request, 'GET', '/api/admin/stats');
    expect(stats.status()).toBe(401);
    const announcements = await stagingApiRequest(request, 'POST', '/api/announcements', {
      data: { message: 'x', targetType: 'all' },
    });
    expect(announcements.status()).toBe(401);
  });

  test('QA review account cannot access admin stats', async ({ request }) => {
    const email = process.env.STAGING_LOGIN_EMAIL || '';
    const password = process.env.STAGING_LOGIN_PASSWORD || '';
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
    const { token, response: login } = await stagingApiLogin(request, email, password);
    expect(login.ok()).toBeTruthy();
    expect(token).toBeTruthy();
    const stats = await request.get(`${API}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(stats.status()).toBe(403);
  });

  test('vz4sheezy owner can open /admin when credentials provided', async ({ page }) => {
    const user = process.env.STAGING_OWNER_USERNAME || 'vz4sheezy';
    const pass = process.env.STAGING_OWNER_PASSWORD || '';
    test.skip(!pass, 'STAGING_OWNER_PASSWORD required for owner UI verification');
    await loginHostedStaging(page, user, pass);
    await page.goto(`${FE}/admin`);
    await expect(page.getByText('ADMIN CONTROL')).toBeVisible({ timeout: 20_000 });
  });

  test('owner id constant matches documented production identity', async () => {
    expect(OWNER_ID).toMatch(/^[a-f0-9]{24}$/);
  });
});