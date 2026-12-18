import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { LOGIN_PASSWORD_PLACEHOLDER } from './hosted-staging-login';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';
const shotDir = 'docs/screenshots/onboarding-journey';

function journeyId(prefix: string) {
  return `${prefix}_${Date.now().toString(36).slice(-8)}`;
}

test.describe('Complete zodiac onboarding (staging)', () => {
  test('UI registration through participation, rewards context, and re-login', async ({ page }, testInfo) => {
    test.setTimeout(300_000);
    const wake = await wakeHostedStagingApi(page.request);
    expect(wake.ready, 'staging API wake').toBeTruthy();

    const runId = journeyId('qa_onboard_z');
    const username = runId;
    const email = `${runId}@example.invalid`;
    const password = `Qa_${runId}_9x`;

    await page.goto('/');
    await page.getByRole('button', { name: 'INITIALIZE' }).click();
    await page.getByPlaceholder(/letters, numbers/i).fill(username);
    await page.getByPlaceholder(/email or username/i).fill(email);
    await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
    await page.getByLabel('Birth date').fill('2000-01-25');
    const preview = page.getByTestId('zodiac-faction-preview');
    if (await preview.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await expect(preview).toContainText(/Aquarius.*Quantum Veil/i);
    }
    await page.screenshot({ path: `${shotDir}/01-auth-preview-${testInfo.project.name}.png`, fullPage: true });

    await page.getByRole('button', { name: 'CREATE NODE' }).click();
    await expect(page.getByText('ACCESS GRANTED')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByTestId('faction-reveal-assigned')).toContainText('QUANTUM VEIL', { timeout: 20_000 });
    await page.screenshot({ path: `${shotDir}/02-faction-reveal-${testInfo.project.name}.png`, fullPage: true });
    await page
      .getByTestId('faction-reveal-continue')
      .or(page.getByRole('button', { name: 'ENTER THE NETWORK' }))
      .click();

    await expect(page.getByTestId('first-run-profile-setup')).toBeVisible({ timeout: 20_000 });
    await page.getByLabel('Display name').fill('Quantum Initiate');
    await page.getByLabel('Bio').fill('First-run staging journey — zodiac assigned at signup.');
    await page.screenshot({ path: `${shotDir}/03-profile-setup-${testInfo.project.name}.png`, fullPage: true });
    await page.getByRole('button', { name: 'SAVE & DISCOVER' }).click();

    await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 120_000 });
    await page.goto('/feed');
    await expect(
      page
        .getByTestId('civilization-welcome-banner')
        .or(page.getByTestId('feed-empty-state'))
        .or(page.locator('video'))
        .first(),
    ).toBeVisible({ timeout: 45_000 });
    const welcome = page.getByTestId('civilization-welcome-banner');
    if (await welcome.isVisible().catch(() => false)) {
      await expect(welcome).toContainText(/Welcome to the network/i);
    }

    await page.goto('/profile');
    await expect(
      page
        .getByTestId('participation-ledger-panel')
        .or(page.getByTestId('progression-onboarding-hint'))
        .or(page.getByTestId('faction-contribution'))
        .or(page.getByText(/Personal progression has not been evaluated yet/i))
        .first(),
    ).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('faction-contribution').or(page.getByText(/Quantum Veil/i)).first()).toBeVisible({
      timeout: 30_000,
    });

    await page.goto('/factions/quantum_veil');
    await expect(page.getByTestId('faction-destination')).toBeVisible({ timeout: 45_000 });
    await expect(page.getByTestId('faction-founding-leader')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('faction-assignment-locked')).toBeVisible();
    await page.screenshot({ path: `${shotDir}/04-faction-leader-${testInfo.project.name}.png`, fullPage: true });

    await page.goto('/explore');
    await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 45_000 });

    await page.goto('/feed');
    const likeBtn = page.getByRole('button', { name: /^LIKE$/i }).first();
    if (await likeBtn.isVisible({ timeout: 8_000 }).catch(() => false)) {
      await likeBtn.click();
      await expect(page.getByRole('button', { name: /LIKED|LIKE/i }).first()).toBeVisible({ timeout: 15_000 });
    }

    await page.getByTitle('Logout').click();
    await expect(page.getByRole('button', { name: 'LINK_IN' })).toBeVisible({ timeout: 30_000 });

    await page.getByRole('button', { name: 'LINK_IN' }).click();
    await page.getByPlaceholder(/email or username/i).fill(email);
    await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
    await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
    await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 90_000 });

    const token = await page.evaluate(() => localStorage.getItem('cdToken'));
    expect(token).toBeTruthy();
    const me = await page.request.get(`${stagingApi}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(me.ok()).toBeTruthy();
    const meBody = await me.json();
    expect(meBody.user.faction).toBe('Quantum Veil');
    expect(meBody.user.zodiacSign).toBe('Aquarius');
    expect(meBody.user.factionAssignmentLocked).toBe(true);
    await page.goto('/profile');
    await expect(page.getByText(/Quantum Initiate/i).first()).toBeVisible({ timeout: 30_000 });

    await wakeHostedStagingApi(page.request);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      await page.goto('/factions/quantum_veil');
      if (await page.getByTestId('faction-destination').isVisible({ timeout: 45_000 }).catch(() => false)) break;
      if (await page.getByTestId('faction-error-state').isVisible().catch(() => false)) {
        await wakeHostedStagingApi(page.request);
        await page.getByRole('button', { name: 'RETRY' }).click();
      }
    }
    await expect(page.getByTestId('faction-destination')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('faction-assignment-locked')).toBeVisible({ timeout: 30_000 });
    await page.screenshot({ path: `${shotDir}/05-after-relogin-${testInfo.project.name}.png`, fullPage: true });
  });
});

test.describe('Independent signup policy (staging API)', () => {
  test('independent registration remains joinable and unlocked', async ({ request }) => {
    test.setTimeout(120_000);
    const wake = await wakeHostedStagingApi(request);
    expect(wake.ready).toBeTruthy();

    const runId = journeyId('qa_onboard_i');
    const register = await request.post(`${stagingApi}/api/auth/register`, {
      data: {
        username: runId,
        email: `${runId}@example.invalid`,
        password: `Qa_${runId}_9x`,
        independent: true,
      },
      timeout: 120_000,
    });
    expect(register.status()).toBe(201);
    const body = await register.json();
    expect(body.user.faction).toBe('Unaffiliated');
    expect(body.user.factionAssignmentLocked).toBe(false);

    const join = await request.post(`${stagingApi}/api/factions/neon_wraith/join`, {
      headers: { Authorization: `Bearer ${body.token}` },
    });
    expect(join.ok()).toBeTruthy();
  });
});