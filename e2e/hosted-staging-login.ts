import { expect, Page } from '@playwright/test';

export const LOGIN_IDENTIFIER_PLACEHOLDER = 'email or username';
export const LOGIN_PASSWORD_PLACEHOLDER = '••••••••';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

/** Login on hosted staging (auth boot sequence ~2s, then LINK_IN form). */
export async function loginHostedStaging(page: Page, identifier: string, password: string) {
  await page.request.get(`${stagingApi}/api/health`, { timeout: 120_000 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'LINK_IN' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'LINK_IN' }).click();
  await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(identifier);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(
    page.getByRole('button', { name: 'HOME' }).or(page.getByText('CYBER//DOPE', { exact: true })).first(),
  ).toBeVisible({ timeout: 120_000 });
}