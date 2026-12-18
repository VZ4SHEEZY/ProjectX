import { expect, Page } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';

export const LOGIN_IDENTIFIER_PLACEHOLDER = 'email or username';
export const LOGIN_PASSWORD_PLACEHOLDER = '••••••••';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

/** Login on hosted staging (auth boot sequence ~2s, then LINK_IN form). */
export async function loginHostedStaging(page: Page, identifier: string, password: string) {
  const wake = await wakeHostedStagingApi(page.request);
  if (!wake.ready) throw new Error('Staging API did not wake (Render hibernate / edge limit)');
  const home = page
    .getByTestId('desktop-discovery-feed')
    .or(page.getByTestId('mobile-discovery-feed'))
    .or(page.getByRole('button', { name: 'HOME' }))
    .or(page.getByText('CYBER//DOPE', { exact: true }));

  const seedSessionFromApi = async () => {
    let apiLogin = await page.request.post(`${stagingApi}/api/auth/login`, {
      data: { email: identifier, password },
      timeout: 90_000,
    });
    for (let attempt = 0; !apiLogin.ok() && [503, 502, 504].includes(apiLogin.status()) && attempt < 4; attempt += 1) {
      await page.waitForTimeout(8_000 + attempt * 4_000);
      apiLogin = await page.request.post(`${stagingApi}/api/auth/login`, {
        data: { email: identifier, password },
        timeout: 90_000,
      });
    }
    if (!apiLogin.ok()) {
      throw new Error(`Hosted staging login failed: HTTP ${apiLogin.status()}`);
    }
    const payload = await apiLogin.json();
    await page.goto('/');
    await page.evaluate(({ token, user }) => {
      localStorage.setItem('cdToken', token);
      localStorage.setItem('cdUser', JSON.stringify(user));
    }, { token: payload.token, user: payload.user });
    await page.goto('/feed');
  };

  try {
    await seedSessionFromApi();
    await expect(home.first()).toBeVisible({ timeout: 60_000 });
    return;
  } catch {
    /* fall through to UI login when API path fails mid-hibernate */
  }

  await page.goto('/');
  await expect(page.getByRole('button', { name: 'LINK_IN' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'LINK_IN' }).click();
  await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(identifier);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  const granted = page.getByText('ACCESS GRANTED');
  const entered = await Promise.race([
    granted.waitFor({ state: 'visible', timeout: 45_000 }).then(() => 'granted' as const).catch(() => null),
    home.first().waitFor({ state: 'visible', timeout: 45_000 }).then(() => 'home' as const).catch(() => null),
  ]);
  if (!entered) {
    await seedSessionFromApi();
  }
  await expect(home.first()).toBeVisible({ timeout: 60_000 });
}