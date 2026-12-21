import { test } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const OUT = process.env.SCREENSHOT_MILESTONE_DIR || 'docs/screenshots/mobile-design-2026-12-21';

function shot(file: string) {
  return path.join(process.cwd(), OUT, file);
}

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

const ROUTES: [string, string][] = [
  ['/experience-preview/discover', 'discover'],
  ['/experience-preview/explore', 'explore'],
  ['/experience-preview/profile', 'personal-world'],
  ['/experience-preview/creator', 'creator-studio'],
  ['/messages', 'messages'],
  ['/factions', 'factions'],
  ['/profile', 'profile-rewards'],
  ['/outrider', 'outrider'],
  ['/feed', 'classic-feed'],
];

test('capture mobile design milestone surfaces', async ({ page }, testInfo) => {
  test.setTimeout(300_000);
  const tag = testInfo.project.name.startsWith('mobile') ? 'mobile' : 'desktop';
  await loginHostedStaging(page, email, password);

  if (tag === 'mobile') {
    await page.setViewportSize({ width: 390, height: 844 });
  }

  for (const [route, name] of ROUTES) {
    await page.goto(route);
    if (route.startsWith('/experience-preview')) {
      await page.getByTestId('experience-preview-shell').waitFor({ timeout: 90_000 }).catch(() => undefined);
    }
    if (route === '/messages') {
      await page.getByTestId('messages-inbox-shell').waitFor({ timeout: 60_000 }).catch(() => undefined);
    }
    if (route === '/outrider') {
      await page.getByTestId('outrider-glass-ready').waitFor({ timeout: 90_000 }).catch(() => undefined);
    }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: shot(`${tag}-${name}.png`), fullPage: false });
  }
});