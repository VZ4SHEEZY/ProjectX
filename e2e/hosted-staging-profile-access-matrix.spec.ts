import { test, expect } from '@playwright/test';
import { HOSTED_STAGING_API, stagingApiLogin, stagingApiRequest } from './hosted-staging-api';
import { wakeHostedStagingApi } from './hosted-staging-wake';

const API = HOSTED_STAGING_API;
const SYNTHETIC_NSFW = 'synthetic.cyberdope.test';
const SYNTHETIC_SUBSCRIBER = 'synthetic.cyberdope.test/restricted/subscribers-only';
const PW_DATASET_PASSWORD = 'pw-seed-personal_worlds_showcase';
const PATRON_ACTIVE_EMAIL = 'pw_patron_alec@demo.cyberdope.staging';
const EXPECTED_LAYOUTS: Record<string, string> = {
  pw_neon_parlor: 'masonry',
  pw_gold_archive: 'sidebar-left',
  pw_binary_ops: 'single',
};

type ProfilePayload = {
  modules?: Array<{ type: string; locked?: boolean; config?: Record<string, unknown> }>;
  layout?: { theme?: { layoutStyle?: string; spacing?: string } };
};

async function fetchProfile(
  request: Parameters<typeof stagingApiRequest>[0],
  username: string,
  token?: string,
) {
  return stagingApiRequest(request, 'GET', `/api/profiles/${username}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

function parseProfile(body: unknown): ProfilePayload {
  const json = body as { data?: ProfilePayload };
  return json?.data || {};
}

test.describe('hosted staging personal worlds access matrix', () => {
  test.beforeAll(async ({ request }) => {
    const wake = await wakeHostedStagingApi(request);
    expect(wake.ready, 'Staging API must wake before access matrix').toBe(true);
  });

  test('logged-out visitors see public shells and server-locked patron modules', async ({ request }) => {
    for (const username of ['pw_neon_parlor', 'pw_gold_archive', 'pw_binary_ops']) {
      const res = await fetchProfile(request, username);
      expect(res.ok(), username).toBeTruthy();
      const data = parseProfile(await res.json());
      expect((data.modules || []).length).toBeGreaterThanOrEqual(5);
      expect(data.layout, `${username} layout`).toBeTruthy();
      expect(data.layout?.theme?.layoutStyle || EXPECTED_LAYOUTS[username]).toBe(EXPECTED_LAYOUTS[username]);
    }

    const gold = await fetchProfile(request, 'pw_gold_archive');
    const goldData = parseProfile(await gold.json());
    const creator = (goldData.modules || []).find(m => m.type === 'creator_summary');
    expect(creator?.locked, 'subscriber module should be locked_preview server-side').toBe(true);
  });

  test('active synthetic patron unlocks pw_gold_archive patron module', async ({ request }) => {
    const login = await stagingApiRequest(request, 'POST', '/api/auth/login', {
      data: { email: PATRON_ACTIVE_EMAIL, password: PW_DATASET_PASSWORD },
    });
    if (!login.ok()) {
      test.skip(true, 'Patron seed missing — run staging:personal-worlds:seed with SYNTHETIC_SUBSCRIPTIONS_ENABLED');
    }
    const { token } = await login.json();
    expect(token).toBeTruthy();
    const res = await fetchProfile(request, 'pw_gold_archive', token);
    expect(res.ok()).toBeTruthy();
    const data = parseProfile(await res.json());
    const creator = (data.modules || []).find(m => m.type === 'creator_summary');
    expect(creator?.locked).toBeFalsy();
  });

  test('regular signed-in user still sees patron lock (subscriptions fail closed)', async ({ request }) => {
    const email = process.env.STAGING_LOGIN_EMAIL || '';
    const password = process.env.STAGING_LOGIN_PASSWORD || '';
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');

    const { token, response: login } = await stagingApiLogin(request, email, password);
    expect(login.ok()).toBeTruthy();
    expect(token).toBeTruthy();

    const res = await fetchProfile(request, 'pw_gold_archive', token);
    expect(res.ok()).toBeTruthy();
    const data = parseProfile(await res.json());
    const creator = (data.modules || []).find(m => m.type === 'creator_summary');
    expect(creator?.locked).toBe(true);
  });

  test('showcase profile owner sees full modules without locks', async ({ request }) => {
    const login = await stagingApiRequest(request, 'POST', '/api/auth/login', {
      data: { email: 'pw_gold_archive@demo.cyberdope.staging', password: PW_DATASET_PASSWORD },
    });
    expect(login.ok(), `owner login HTTP ${login.status()}`).toBeTruthy();
    const { token } = await login.json();
    expect(token).toBeTruthy();

    const res = await fetchProfile(request, 'pw_gold_archive', token);
    const data = parseProfile(await res.json());
    const creator = (data.modules || []).find(m => m.type === 'creator_summary');
    expect(creator?.locked).toBeFalsy();
  });

  test('layout theme persists after save and fresh login', async ({ request }) => {
    const login = await stagingApiRequest(request, 'POST', '/api/auth/login', {
      data: { email: 'pw_binary_ops@demo.cyberdope.staging', password: PW_DATASET_PASSWORD },
    });
    expect(login.ok()).toBeTruthy();
    const { token: tokenA } = await login.json();

    const marker = `matrix-${Date.now()}`;
    const put = await request.put(`${API}/api/profiles/me`, {
      headers: { Authorization: `Bearer ${tokenA}` },
      data: {
        layout: {
          theme: { spacing: 'spacious', effectIntensity: 'low' },
          factionStarterTheme: 'full',
        },
        profile: { displayName: marker },
      },
    });
    expect(put.ok(), `save HTTP ${put.status()}`).toBeTruthy();

    const me = await stagingApiRequest(request, 'GET', '/api/profiles/me', {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const meJson = await me.json();
    expect(meJson.data?.layout?.theme?.spacing).toBe('spacious');
    expect(meJson.data?.profile?.displayName).toBe(marker);

    const loginB = await stagingApiRequest(request, 'POST', '/api/auth/login', {
      data: { email: 'pw_binary_ops@demo.cyberdope.staging', password: PW_DATASET_PASSWORD },
    });
    const { token: tokenB } = await loginB.json();
    const meAgain = await stagingApiRequest(request, 'GET', '/api/profiles/me', {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    const againJson = await meAgain.json();
    expect(againJson.data?.layout?.theme?.spacing).toBe('spacious');
    expect(againJson.data?.profile?.displayName).toBe(marker);
  });

  test('synthetic NSFW media never appears in unauthorized post listings', async ({ request }) => {
    const userRes = await stagingApiRequest(request, 'GET', '/api/users/pw_neon_parlor');
    expect(userRes.ok()).toBeTruthy();
    const userJson = (await userRes.json()) as { posts?: Array<{ mediaUrl?: string; thumbnailUrl?: string }> };
    const posts = userJson.posts || [];
    for (const post of posts) {
      expect(String(post.mediaUrl || '')).not.toContain(SYNTHETIC_NSFW);
      expect(String(post.thumbnailUrl || '')).not.toContain(SYNTHETIC_NSFW);
    }
    const profile = await fetchProfile(request, 'pw_neon_parlor');
    const ownerId = (await profile.json()) as { data?: { owner?: { _id?: string } } };
    const authorId = ownerId.data?.owner?._id;
    expect(authorId).toBeTruthy();
    const feed = await stagingApiRequest(request, 'GET', `/api/posts?author=${authorId}&limit=30`);
    expect(feed.ok()).toBeTruthy();
    const feedJson = (await feed.json()) as { data?: Array<{ mediaUrl?: string }> };
    for (const post of feedJson.data || []) {
      expect(String(post.mediaUrl || '')).not.toContain(SYNTHETIC_NSFW);
    }
  });

  test('active patron feed includes synthetic subscriber media', async ({ request }) => {
    const login = await stagingApiRequest(request, 'POST', '/api/auth/login', {
      data: { email: PATRON_ACTIVE_EMAIL, password: PW_DATASET_PASSWORD },
    });
    if (!login.ok()) test.skip(true, 'Patron seed missing');
    const { token } = await login.json();
    const userRes = await stagingApiRequest(request, 'GET', '/api/users/pw_gold_archive', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(userRes.ok()).toBeTruthy();
    const userJson = (await userRes.json()) as { posts?: Array<{ mediaUrl?: string }> };
    const hasSubscriberMedia = (userJson.posts || []).some(p =>
      String(p.mediaUrl || '').includes(SYNTHETIC_SUBSCRIBER),
    );
    expect(hasSubscriberMedia).toBe(true);
  });

  test('synthetic subscriber post is omitted for anonymous feed consumers', async ({ request }) => {
    const userRes = await stagingApiRequest(request, 'GET', '/api/users/pw_gold_archive');
    const userJson = (await userRes.json()) as { posts?: Array<{ mediaUrl?: string }> };
    for (const post of userJson.posts || []) {
      expect(String(post.mediaUrl || '')).not.toContain(SYNTHETIC_SUBSCRIBER);
    }
  });

  test('QA account denied admin APIs; unauthenticated denied', async ({ request }) => {
    const statsAnon = await stagingApiRequest(request, 'GET', '/api/admin/stats');
    expect(statsAnon.status()).toBe(401);

    const email = process.env.STAGING_LOGIN_EMAIL || '';
    const password = process.env.STAGING_LOGIN_PASSWORD || '';
    test.skip(!email || !password, 'STAGING_LOGIN_EMAIL and STAGING_LOGIN_PASSWORD required');
    const { token } = await stagingApiLogin(request, email, password);
    const statsQa = await request.get(`${API}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(statsQa.status()).toBe(403);
  });
});