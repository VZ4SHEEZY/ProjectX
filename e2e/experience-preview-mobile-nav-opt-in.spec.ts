import { test, expect, login } from './fixtures';

test('mobile experience OS nav opt-in routes profile and creator to preview', async ({
  monitoredPage: page,
}, testInfo) => {
  test.skip(!testInfo.project.name.startsWith('mobile'), 'mobile-only experience opt-in');

  await login(page);
  await page.getByTitle('Settings').click();
  await page.getByRole('button', { name: 'Appearance' }).click();
  await expect(page.getByTestId('experience-preview-opt-in-row')).toBeVisible();
  await page.getByTestId('experience-preview-opt-in-toggle').click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('cdExperiencePreviewMobileNav')))
    .toBe('1');
  await page.getByLabel('Close settings').click();

  await page.getByRole('button', { name: 'WORLD' }).click();
  await page.waitForURL(/\/experience-preview\/profile/, { timeout: 30_000 });
  await expect(page.getByTestId('experience-preview-shell')).toBeVisible();
  await expect(page.getByTestId('experience-preview-personal-world')).toBeVisible();

  await page.goto('/feed');
  await page.getByLabel('Open navigation').click();
  await page.getByRole('button', { name: 'CREATOR STUDIO' }).click();
  await page.waitForURL(/\/experience-preview\/creator/, { timeout: 30_000 });
  await expect(page.getByTestId('experience-preview-creator-studio')).toBeVisible();
});