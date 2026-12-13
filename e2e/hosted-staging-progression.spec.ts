import { test, expect } from '@playwright/test';

const API = process.env.HOSTED_STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';

test.describe('hosted staging progression presentation', () => {
  test('faction API exposes aggregate progression when seeded', async ({ request }) => {
    const res = await request.get(`${API}/api/factions/neon_wraith`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.data?.name).toMatch(/Neon Wraith/i);
    expect(['available', 'unavailable']).toContain(body.data?.progression?.state);
  });

  test('authenticated progression endpoint is enabled or fail-closed', async ({ request }) => {
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
    const login = await request.post(`${API}/api/auth/login`, {
      data: { email, password },
    });
    expect(login.ok()).toBeTruthy();
    const { token } = await login.json();
    const me = await request.get(`${API}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(me.ok()).toBeTruthy();
    const user = (await me.json()).user;
    const userId = user?.id || user?._id;
    expect(userId).toBeTruthy();
    const progression = await request.get(`${API}/api/progression/users/${userId}`, {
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
    await page.goto(`${FE}/auth`);
    await page.getByPlaceholder('email or username').fill(email);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
    await expect(page.getByText('CYBER//DOPE', { exact: true }).first()).toBeVisible({ timeout: 90_000 });
    await page.goto(`${FE}/profile`);
    const panel = page.locator('[data-testid="progression-panel"], [data-testid="progression-panel-status"], [data-testid="progression-demo-label"]');
    await expect(panel.first()).toBeVisible({ timeout: 20_000 });
  });
});