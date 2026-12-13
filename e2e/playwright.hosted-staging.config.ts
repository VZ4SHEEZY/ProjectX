import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';

export default defineConfig({
  testMatch: ['hosted-staging-smoke.spec.ts', 'hosted-staging-monetization.spec.ts', 'hosted-staging-progression.spec.ts', 'hosted-staging-admin.spec.ts'],
  timeout: 120_000,
  retries: 1,
  workers: 1,
  reporter: 'line',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-hosted', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-hosted', use: { ...devices['Pixel 7'] } },
  ],
});