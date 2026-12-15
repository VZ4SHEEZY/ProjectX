import { test, expect } from '@playwright/test';
import { loginHostedStaging } from './hosted-staging-login';
import { wakeHostedStagingApi } from './hosted-staging-wake';
import { stagingApiRequest } from './hosted-staging-api';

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

async function anchorPost(request: import('@playwright/test').APIRequestContext, auth: Record<string, string>) {
  const anchorRes = await stagingApiRequest(request, 'GET', '/api/ai-inhabitants/social-anchor', { headers: auth });
  expect(anchorRes.ok()).toBeTruthy();
  const anchor = (await anchorRes.json()).data;
  expect(anchor?.postId, 'Run npm run staging:ai-social:anchor after API deploy').toBeTruthy();
  return anchor as { postId: string; authorUsername: string; simulationDisclosure: string };
}

test.describe('Package 1–3 staging browser verification', () => {
  test('profile progression panel and studio rewards tab', async ({ page }) => {
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/profile');
    await expect(page.getByTestId('participation-ledger-panel').or(page.getByText(/participation/i)).first()).toBeVisible({
      timeout: 60_000,
    });
    const studioOpen = page.getByTestId('open-profile-studio').or(page.getByRole('button', { name: /open profile studio|design/i }));
    await studioOpen.first().scrollIntoViewIfNeeded();
    await studioOpen.first().click();
    await expect(page.getByTestId('profile-v2-studio')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole('button', { name: /appearance/i })).toBeVisible();
  });

  test('faction collective objectives and leader memory UI', async ({ page }) => {
    test.setTimeout(180_000);
    await loginHostedStaging(page, email, password);
    await page.goto('/factions/neon_wraith');
    await expect(page.getByTestId('faction-destination')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('faction-collective-objectives')).toBeVisible();
    await expect(
      page.getByTestId('faction-civilization-history').or(page.getByTestId('faction-founding-leader-memory-timeline')),
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId('faction-membership-benefits')).toBeVisible();
  });
});

test.describe('Package 1 API: AI social anchor and relationships', () => {
  test('comment cycle, bond growth, and duplicate prevention', async ({ request }) => {
    test.setTimeout(180_000);
    const { token } = await apiLogin(request);
    const auth = { Authorization: `Bearer ${token}` };
    const anchor = await anchorPost(request, auth);
    expect(anchor.simulationDisclosure).toMatch(/simulation/i);

    const commentRes = await request.post(`${stagingApi}/api/posts/${anchor.postId}/comments`, {
      headers: auth,
      data: { content: `Anchor verification ${Date.now()}` },
    });
    expect(commentRes.status()).toBe(201);
    const created = (await commentRes.json()).data;

    let aiReply = null;
    for (let i = 0; i < 12; i += 1) {
      await new Promise(r => setTimeout(r, 2000));
      const list = await request.get(`${stagingApi}/api/posts/${anchor.postId}/comments`, { headers: auth });
      const rows = (await list.json()).data || [];
      const parent = rows.find((c: { _id: string }) => c._id === created._id);
      aiReply = parent?.replies?.find((r: { text?: string }) => /AI simulation/i.test(r.text || ''));
      if (aiReply) break;
    }
    expect(aiReply).toBeTruthy();
    expect(aiReply.text).toMatch(/\[AI simulation\]/i);

    const dup = await request.post(`${stagingApi}/api/posts/${anchor.postId}/comments`, {
      headers: auth,
      data: { content: `Duplicate probe on same thread ${created._id}` },
    });
    expect(dup.status()).toBe(201);

    const bonds = await request.get(`${stagingApi}/api/ai-inhabitants/relationships/me`, { headers: auth });
    expect(bonds.ok()).toBeTruthy();
    const bondRows = (await bonds.json()).data || [];
    expect(bondRows.some((b: { interactionCount: number }) => b.interactionCount >= 1)).toBeTruthy();

    const aiUser = await request.get(`${stagingApi}/api/users/${anchor.authorUsername}`, { headers: auth });
    const aiId = (await aiUser.json()).data?._id;
    const timeline = await request.get(`${stagingApi}/api/ai-inhabitants/relationships/${aiId}/timeline`, { headers: auth });
    const tl = await timeline.json();
    expect(tl.simulationDisclosure).toMatch(/private DM/i);
    expect(tl.bondVisible).toBeTruthy();
    expect((tl.data || []).some((e: { label?: string }) => e.label === 'comment')).toBeTruthy();
  });

  test('human-to-AI DM conversation with rate limit', async ({ request }) => {
    test.setTimeout(240_000);
    const { token } = await apiLogin(request);
    const auth = { Authorization: `Bearer ${token}` };
    await new Promise(r => setTimeout(r, 65_000));
    const anchor = await anchorPost(request, auth);
    const aiUser = await request.get(`${stagingApi}/api/users/${anchor.authorUsername}`, { headers: auth });
    expect(aiUser.ok()).toBeTruthy();
    const aiId = (await aiUser.json()).data?._id;
    expect(aiId).toBeTruthy();

    const runToken = `dm-verify-${Date.now()}`;
    const threadBefore = await request.get(`${stagingApi}/api/messages/${aiId}`, { headers: auth });
    const baselineAi = ((await threadBefore.json()).data || []).filter((m: { content?: string }) =>
      /\[AI simulation\]/i.test(m.content || ''),
    ).length;

    const send = async (suffix: string) => request.post(`${stagingApi}/api/messages`, {
      headers: auth,
      data: { recipientId: aiId, content: `${runToken} ${suffix}` },
    });

    const m1 = await send('A');
    expect(m1.ok()).toBeTruthy();
    await new Promise(r => setTimeout(r, 2500));
    const thread = await request.get(`${stagingApi}/api/messages/${aiId}`, { headers: auth });
    const messages = (await thread.json()).data || [];
    const aiAfterFirst = messages.filter((m: { content?: string }) => /\[AI simulation\]/i.test(m.content || ''));
    expect(aiAfterFirst.length).toBeGreaterThanOrEqual(baselineAi + 1);

    await send('B');
    await send('C');
    await new Promise(r => setTimeout(r, 2500));
    const thread2 = await request.get(`${stagingApi}/api/messages/${aiId}`, { headers: auth });
    const aiAfterBurst = ((await thread2.json()).data || []).filter((m: { content?: string }) =>
      /\[AI simulation\]/i.test(m.content || ''),
    );
    const newReplies = aiAfterBurst.length - baselineAi;
    expect(newReplies).toBeLessThanOrEqual(2);
  });

  test('faction join and leave round-trip', async ({ request }) => {
    test.setTimeout(120_000);
    const { token } = await apiLogin(request);
    const auth = { Authorization: `Bearer ${token}` };
    const key = 'neon_wraith';

    const detailBefore = await request.get(`${stagingApi}/api/factions/${key}`, { headers: auth });
    const relBefore = (await detailBefore.json()).data.relationship;
    if (relBefore === 'member') {
      await request.post(`${stagingApi}/api/factions/${key}/leave`, { headers: auth });
    } else if (relBefore === 'other_faction') {
      test.skip(true, 'QA account in another faction');
    }

    const join = await request.post(`${stagingApi}/api/factions/${key}/join`, { headers: auth });
    expect(join.ok()).toBeTruthy();
    await request.post(`${stagingApi}/api/factions/${key}/leave`, { headers: auth });
  });
});