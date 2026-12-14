import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { HOSTED_STAGING_API, stagingApiLogin, stagingApiRequest } from './hosted-staging-api';

const API = HOSTED_STAGING_API;
const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

test.describe('hosted staging progression presentation', () => {
  test('faction API exposes aggregate progression when seeded', async ({ request }) => {
    const res = await stagingApiRequest(request, 'GET', '/api/factions/neon_wraith');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.data?.name).toMatch(/Neon Wraith/i);
    expect(['available', 'unavailable']).toContain(body.data?.progression?.state);
  });

  test('authenticated progression endpoint is enabled or fail-closed', async ({ request }) => {
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
    const { token, response: login } = await stagingApiLogin(request, email, password);
    expect(login.ok()).toBeTruthy();
    expect(token).toBeTruthy();
    const me = await stagingApiRequest(request, 'GET', '/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(me.ok()).toBeTruthy();
    const user = (await me.json()).user;
    const userId = user?.id || user?._id;
    expect(userId).toBeTruthy();
    const progression = await stagingApiRequest(request, 'GET', `/api/progression/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (progression.status() === 404) {
      test.info().annotations.push({ type: 'note', description: 'Progression flags off or rollout closed — enable staging product env' });
      return;
    }
    expect(progression.status()).toBe(200);
    const payload = await progression.json();
    expect(payload.data?.presentationVersion).toBeTruthy();
    if (payload.data?.projectionState === 'available') {
      expect(payload.data?.dataSource).toBe('staging_demonstration');
      expect(payload.data?.level).toBeGreaterThan(1);
    }
  });

  test('profile shell can render progression panel when flags are on', async ({ page }) => {
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
    await loginHostedStaging(page, email, password);
    await page.goto(`${FE}/profile`);
    const panel = page.locator('[data-testid="progression-panel"], [data-testid="progression-panel-status"], [data-testid="progression-demo-label"]');
    await expect(panel.first()).toBeVisible({ timeout: 20_000 });
  });
});