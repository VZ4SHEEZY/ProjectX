import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { wakeHostedStagingApi } from './hosted-staging-wake';

const email = process.env.STAGING_LOGIN_EMAIL || '';
const password = process.env.STAGING_LOGIN_PASSWORD || '';
const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

test.beforeAll(async ({ request }) => {
  test.skip(!email || !password, 'STAGING_LOGIN_* required');
  const wake = await wakeHostedStagingApi(request);
  test.skip(!wake.ready, 'Staging API not awake');
});

test.beforeEach(() => {
  test.skip(!email || !password, 'STAGING_LOGIN_* required');
});

async function apiLogin(request: import('@playwright/test').APIRequestContext) {
  const res = await request.post(`${stagingApi}/api/auth/login`, {
    data: { email, password },
    timeout: 90_000,
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  return { token: body.token as string, user: body.user as { _id: string; faction?: string } };
}

test.describe('Package 1–3 staging browser verification', () => {
  test('profile progression panel and studio rewards tab', async ({ page }) => {
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/profile');
    await expect(page.getByTestId('participation-ledger-panel').or(page.getByText(/participation/i)).first()).toBeVisible({
      timeout: 60_000,
    });
    const studioOpen = page.getByTestId('open-profile-studio').or(page.getByRole('button', { name: /open profile studio/i }));
    await studioOpen.first().click();
    await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'rewards' }).click();
    await expect(page.getByTestId('theme-editor-rewards')).toBeVisible();
  });

  test('faction discovery, membership UI, and leader memory', async ({ page }) => {
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/factions');
    await expect(page.getByTestId('faction-directory')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('faction-compare-strip')).toBeVisible();
    await page.goto('/factions/neon_wraith');
    await expect(page.getByTestId('faction-destination')).toBeVisible();
    await expect(page.getByTestId('faction-membership-benefits')).toBeVisible();
    const join = page.getByTestId('faction-join-button');
    const leave = page.getByTestId('faction-leave-button');
    const hasJoin = await join.isVisible().catch(() => false);
    const hasLeave = await leave.isVisible().catch(() => false);
    expect(hasJoin || hasLeave).toBeTruthy();
    const memory = page.getByTestId('founding-leader-memory-timeline');
    if (await memory.isVisible().catch(() => false)) {
      await expect(memory.locator('li').first()).toBeVisible();
    }
  });
});

test.describe('Package 3 API: bounded AI social', () => {
  test('comment on AI post receives deterministic staged reply', async ({ request }) => {
    test.setTimeout(180_000);
    const { token, user } = await apiLogin(request);
    const auth = { Authorization: `Bearer ${token}` };

    const feed = await request.get(`${stagingApi}/api/posts?limit=40`, { headers: auth });
    expect(feed.ok()).toBeTruthy();
    const posts = (await feed.json()).data || [];
    const aiPost = posts.find(
      (p: { author?: { isAiActor?: boolean; _id?: string } }) =>
        p.author?.isAiActor && p.author._id !== user._id,
    );
    test.skip(!aiPost, 'No public AI-authored post on staging feed');

    const commentRes = await request.post(`${stagingApi}/api/posts/${aiPost._id}/comments`, {
      headers: auth,
      data: { content: `Staging verification ping ${Date.now()}` },
    });
    expect(commentRes.status()).toBe(201);
    const created = (await commentRes.json()).data;

    let aiReply = null;
    for (let i = 0; i < 12; i += 1) {
      await new Promise(r => setTimeout(r, 2000));
      const list = await request.get(`${stagingApi}/api/posts/${aiPost._id}/comments`, { headers: auth });
      const rows = (await list.json()).data || [];
      const parent = rows.find((c: { _id: string }) => c._id === created._id);
      const replies = parent?.replies || [];
      aiReply = replies.find((r: { text?: string }) => /AI simulation/i.test(r.text || ''));
      if (aiReply) break;
    }
    expect(aiReply, 'bounded AI reply should appear on staging').toBeTruthy();
  });

  test('faction join and leave round-trip', async ({ request }) => {
    test.setTimeout(120_000);
    const { token } = await apiLogin(request);
    const auth = { Authorization: `Bearer ${token}` };
    const key = 'neon_wraith';

    const detailBefore = await request.get(`${stagingApi}/api/factions/${key}`, { headers: auth });
    expect(detailBefore.ok()).toBeTruthy();
    const relBefore = (await detailBefore.json()).data.relationship;

    if (relBefore === 'member') {
      const leave = await request.post(`${stagingApi}/api/factions/${key}/leave`, { headers: auth });
      expect(leave.ok()).toBeTruthy();
    } else if (relBefore === 'other_faction') {
      test.skip(true, 'QA account affiliated with another faction — manual leave required');
    }

    const join = await request.post(`${stagingApi}/api/factions/${key}/join`, { headers: auth });
    expect(join.ok()).toBeTruthy();
    const joinBody = await join.json();
    expect(['joined', 'already_member']).toContain(joinBody.data?.outcome);

    const detailMember = await request.get(`${stagingApi}/api/factions/${key}`, { headers: auth });
    expect((await detailMember.json()).data.relationship).toBe('member');

    const leave = await request.post(`${stagingApi}/api/factions/${key}/leave`, { headers: auth });
    expect(leave.ok()).toBeTruthy();
  });
});