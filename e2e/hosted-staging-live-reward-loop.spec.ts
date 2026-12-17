import { test, expect } from '@playwright/test';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { LOGIN_PASSWORD_PLACEHOLDER } from './hosted-staging-login';

const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';
const shotDir = 'docs/screenshots/live-reward-loop';

type ProgressionView = {
  projectionState: string;
  level?: number;
  dataSource?: string;
  unlocks?: { unlocked: Array<{ id: string }> };
};

async function waitForSignalMarkUnlock(
  request: import('@playwright/test').APIRequestContext,
  userId: string,
  auth: Record<string, string>,
  timeoutMs = 180_000,
) {
  const deadline = Date.now() + timeoutMs;
  let last: ProgressionView | null = null;
  while (Date.now() < deadline) {
    const res = await request.get(`${stagingApi}/api/progression/users/${userId}`, { headers: auth, timeout: 120_000 });
    if (res.ok()) {
      const body = await res.json();
      last = body.data as ProgressionView;
      const unlocked = last.unlocks?.unlocked?.some(u => u.id === 'signal_mark');
      if (
        last.projectionState === 'available'
        && unlocked
        && last.dataSource !== 'staging_demonstration'
        && (last.level ?? 0) >= 1
      ) {
        return last;
      }
    }
    await new Promise(r => setTimeout(r, 5_000));
  }
  throw new Error(`Timed out waiting for live signal_mark unlock; last=${JSON.stringify(last)}`);
}

test('live progression: earn Signal Mark, equip in Studio, persist across re-login', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  const wake = await wakeHostedStagingApi(page.request);
  expect(wake.ready).toBeTruthy();

  const runId = `ql${Date.now().toString(36).slice(-6)}`;
  const username = runId;
  const email = `${runId}@example.invalid`;
  const password = `Qa_${runId}_9x`;

  await page.goto('/');
  await page.getByRole('button', { name: 'INITIALIZE' }).click();
  await page.getByPlaceholder(/letters, numbers/i).fill(username);
  await page.getByPlaceholder(/email or username/i).fill(email);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByLabel('Birth date').fill('2000-01-25');
  await page.getByRole('button', { name: 'CREATE NODE' }).click();
  await expect(
    page.getByText('ACCESS GRANTED').or(page.getByTestId('faction-reveal-assigned')),
  ).toBeVisible({ timeout: 90_000 });
  await expect(page.getByTestId('faction-reveal-assigned')).toContainText('QUANTUM VEIL', { timeout: 30_000 });
  await page
    .getByTestId('faction-reveal-continue')
    .or(page.getByRole('button', { name: 'ENTER THE NETWORK' }))
    .click();

  await expect(page.getByTestId('first-run-profile-setup')).toBeVisible({ timeout: 30_000 });
  await page.getByLabel('Display name').fill('Live Reward Initiate');
  await page.getByLabel('Bio').fill('Earned Signal Mark via live staging progression.');
  await page.getByRole('button', { name: 'SAVE & DISCOVER' }).click();
  await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 90_000 });

  const token = await page.evaluate(() => localStorage.getItem('cdToken'));
  const userJson = await page.evaluate(() => localStorage.getItem('cdUser'));
  expect(token).toBeTruthy();
  const user = JSON.parse(userJson!);
  const userId = String(user._id || user.id);
  const auth = { Authorization: `Bearer ${token}` };

  const me = await page.request.get(`${stagingApi}/api/auth/me`, { headers: auth });
  expect(me.ok()).toBeTruthy();
  const meBody = await me.json();
  expect(meBody.user.faction).toBe('Quantum Veil');
  expect(meBody.user.factionAssignmentLocked).toBe(true);

  const forge = await page.request.put(`${stagingApi}/api/profiles/me`, {
    headers: { ...auth, 'Content-Type': 'application/json' },
    data: { layout: { progressionCosmetics: { activeBadgeId: 'legend_mark' } } },
  });
  expect(forge.ok()).toBeTruthy();
  const layoutRes = await page.request.get(`${stagingApi}/api/profiles/me`, { headers: auth });
  const layoutBody = await layoutRes.json();
  expect(layoutBody.data?.layout?.progressionCosmetics?.activeBadgeId).not.toBe('legend_mark');

  const post = await page.request.post(`${stagingApi}/api/posts`, {
    headers: auth,
    data: { content: `Live loop participation ${runId}`, type: 'text', visibility: 'public' },
  });
  expect(post.status()).toBe(201);
  const postBody = await post.json();
  const postId = postBody.data?._id || postBody.post?._id;

  const dup = await page.request.post(`${stagingApi}/api/posts`, {
    headers: auth,
    data: { content: `Live loop participation ${runId}`, type: 'text', visibility: 'public' },
  });
  expect(dup.status()).toBe(201);

  let ledgerOk = false;
  const ledgerDeadline = Date.now() + 180_000;
  while (Date.now() < ledgerDeadline && !ledgerOk) {
    const ledger = await page.request.get(`${stagingApi}/api/progression/me/participation`, { headers: auth });
    expect(ledger.ok()).toBeTruthy();
    const ledgerBody = await ledger.json();
    expect(ledgerBody.data.recognition.firstSignalEarned).toBe(true);
    if (ledgerBody.data.safeguards.workerState === 'live' && ledgerBody.data.counts.processed >= 1) {
      ledgerOk = true;
    } else {
      await new Promise(r => setTimeout(r, 5_000));
    }
  }
  expect(ledgerOk).toBeTruthy();

  const progression = await waitForSignalMarkUnlock(page.request, userId, auth);
  expect(progression.level).toBeGreaterThanOrEqual(1);

  await page.goto('/profile');
  await expect(page.getByTestId('progression-panel').or(page.getByTestId('progression-onboarding-hint'))).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByTestId('progression-demo-label')).toHaveCount(0);
  await expect(page.getByTestId('first-participation-signal')).toBeVisible({ timeout: 30_000 });

  const studioBtn = page.getByTestId('open-profile-studio');
  await studioBtn.scrollIntoViewIfNeeded();
  await studioBtn.click();
  await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByTestId('theme-editor-rewards').or(page.locator('.profile-studio-workspace'))).toBeVisible({
    timeout: 30_000,
  });
  await page.getByRole('button', { name: /^rewards$/i }).click();
  const signalBtn = page.getByTestId('reward-option-unlocked-signal_mark');
  await expect(signalBtn).toBeVisible({ timeout: 45_000 });
  await signalBtn.click();
  await page.getByRole('button', { name: /save & publish/i }).click();
  await expect(page.getByText(/profile published/i)).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Close' }).or(page.locator('[aria-label="Close"]')).first().click();

  await page.goto('/profile');
  await page.reload();
  await expect(page.getByTestId('progression-badge').first()).toContainText(/signal mark/i, { timeout: 45_000 });
  await page.screenshot({ path: `${shotDir}/${testInfo.project.name}-equipped.png`, fullPage: true });

  await page.getByTitle('Logout').click();
  await expect(page.getByRole('button', { name: 'LINK_IN' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'LINK_IN' }).click();
  await page.getByPlaceholder(/email or username/i).fill(email);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(page.getByRole('button', { name: 'HOME' }).first()).toBeVisible({ timeout: 90_000 });
  await page.goto('/profile');
  await expect(page.getByTestId('progression-badge').first()).toContainText(/signal mark/i, { timeout: 45_000 });

  const afterRelogin = await page.request.get(`${stagingApi}/api/progression/users/${userId}`, {
    headers: { Authorization: `Bearer ${await page.evaluate(() => localStorage.getItem('cdToken'))}` },
  });
  expect(afterRelogin.ok()).toBeTruthy();
  const afterBody = await afterRelogin.json();
  expect(afterBody.data.unlocks.unlocked.some((u: { id: string }) => u.id === 'signal_mark')).toBe(true);
  expect(afterBody.data.dataSource).toBeUndefined();

  const healthA = await page.request.get(`${stagingApi}/api/health`);
  const revA = (await healthA.json()).revision;
  await new Promise(r => setTimeout(r, 8_000));
  const healthB = await page.request.get(`${stagingApi}/api/health`);
  const revB = (await healthB.json()).revision;
  expect(revA).toBeTruthy();
  expect(revB).toBe(revA);

  const reloginToken = await page.evaluate(() => localStorage.getItem('cdToken'));
  const layoutAfter = await page.request.get(`${stagingApi}/api/profiles/me`, {
    headers: { Authorization: `Bearer ${reloginToken}` },
  });
  const layoutAfterBody = await layoutAfter.json();
  expect(layoutAfterBody.data?.layout?.progressionCosmetics?.activeBadgeId).toBe('signal_mark');

  expect(postId).toBeTruthy();
});