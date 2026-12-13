import { test, expect } from '@playwright/test';

const API = process.env.HOSTED_STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';

test.describe('hosted staging monetization readiness', () => {
  test('staging API health reports testnet payment readiness', async ({ request }) => {
    const health = await request.get(`${API}/api/health`);
    expect(health.ok()).toBeTruthy();
    const healthBody = await health.json();
    expect(healthBody.environment).toBe('staging');
    const res = await request.get(`${API}/api/tips/contract/status`);
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.contract?.network).toBe('base-sepolia');
    expect(body.contract?.chainId).toBe(84532);
    if (body.contract?.testnetOnly !== undefined) expect(body.contract.testnetOnly).toBe(true);
  });

  test('frontend bundle loads creator studio route shell', async ({ page }) => {
    await page.goto(`${FE}/auth`);
    await expect(page).toHaveTitle(/CyberDope|Project/i);
  });
});