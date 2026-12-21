import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';

export default defineConfig({
  testMatch: [
    'hosted-staging-*.spec.ts',
    'capture-staging-screenshots.spec.ts',
    'capture-experience-preview.spec.ts',
    'capture-mobile-design-milestone.spec.ts',
    'capture-drip-styles.spec.ts',
    'capture-drip-organic-lab.spec.ts',
    'capture-personal-worlds.spec.ts',
    'visual-regression-hosted-staging.spec.ts',
  ],
  snapshotPathTemplate: '{testDir}/visual-baselines/staging/{projectName}/{arg}{ext}',
  timeout: 180_000,
  retries: 1,
  workers: 1,
  reporter: 'line',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop-hosted', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-hosted', use: { ...devices['Pixel 7'] } },
  ],
});