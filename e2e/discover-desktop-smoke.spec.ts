import { mkdir } from 'node:fs/promises';
import { test, expect, login } from './fixtures';

const artifactRoot = process.env.DISCOVER_ARTIFACT_DIR || 'artifacts/discover-direct';

async function maybeCaptureDesktop(page: import('@playwright/test').Page, name: string) {
  if (process.env.DISCOVER_VISUAL !== '1') return;
  await mkdir(artifactRoot, { recursive: true });
  await page.locator('[data-testid="desktop-discovery-feed"]').screenshot({
    path: `${artifactRoot}/${name}.png`,
  });
}

test('desktop discover feed renders frame, sidebar, and navigation', async ({ monitoredPage: page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('desktop'), 'desktop-only discover layout smoke');

  await page.setViewportSize({ width: 1440, height: 900 });
  await login(page);
  await page.goto('/feed');
  const desktopFeed = page.getByTestId('desktop-discovery-feed');
  await expect(desktopFeed).toBeVisible({ timeout: 15_000 });
  await expect(desktopFeed.getByText('DISCOVERY CHANNEL')).toBeVisible();
  await expect(desktopFeed.getByText('CREATOR NODE')).toBeVisible();
  await expect(desktopFeed.getByRole('button', { name: 'Follow', exact: true })).toBeVisible();
  await expect(desktopFeed.getByRole('button', { name: 'Tip Creator' })).toBeVisible();
  await expect(desktopFeed.getByRole('button', { name: 'Next video' })).toBeEnabled();

  await maybeCaptureDesktop(page, 'after-desktop-discovery');

  await desktopFeed.getByRole('button', { name: 'Next video' }).click();
  await expect(desktopFeed.getByRole('button', { name: 'Previous video' })).toBeEnabled();
});

test('mobile feed keeps vertical layout and navigation regression', async ({ monitoredPage: page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile'), 'mobile-only discover regression');

  await login(page);
  await expect(page.getByTestId('desktop-discovery-feed')).toHaveCount(0);

  if (process.env.DISCOVER_VISUAL === '1') {
    await mkdir(artifactRoot, { recursive: true });
    await page.screenshot({ path: `${artifactRoot}/after-mobile-feed.png`, fullPage: false });
  }

  await page.getByLabel('Open navigation').click();
  await expect(page.getByRole('button', { name: 'PROFILE STUDIO' })).toBeInViewport();
  await page.getByLabel('Close').click();
  await expect(page.getByTitle('Logout')).toBeInViewport();
});