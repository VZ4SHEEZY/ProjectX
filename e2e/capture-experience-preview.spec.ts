import { test } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import path from 'node:path';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const OUT = process.env.SCREENSHOT_MILESTONE_DIR || 'docs/screenshots/experience-overhaul/after';

function shot(file: string) {
  return path.join(process.cwd(), OUT, file);
}

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
});

test('capture experience preview surfaces', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const tag = testInfo.project.name.startsWith('mobile') ? 'mobile' : 'desktop';
  const prefix = `${tag}-`;

  await loginHostedStaging(page, email, password);

  for (const [route, name] of [
    ['/experience-preview', '00-hub'],
    ['/experience-preview/discover', '01-discover'],
    ['/experience-preview/explore', '02-explore'],
    ['/experience-preview/profile', '03-profile'],
  ] as const) {
    await page.goto(route);
    const retry = page.getByRole('button', { name: 'RETRY CONNECTION' });
    if (await retry.isVisible().catch(() => false)) {
      await retry.click();
      await page.waitForTimeout(4_000);
    }
    const shell = page.getByTestId('experience-preview-shell');
    const hub = page.getByTestId('experience-preview-hub');
    const ready = route === '/experience-preview' ? hub : shell;
    await ready.waitFor({ timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: shot(`${prefix}${name}.png`), fullPage: false });
  }
});