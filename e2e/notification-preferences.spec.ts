import { test, expect, runtime, userFor } from './fixtures';

async function tokenFor(request: import('@playwright/test').APIRequestContext, data: Awaited<ReturnType<typeof runtime>>, role: string) {
  const user = userFor(data, role);
  const login = await request.post(`${data.apiURL}/auth/login`, {
    data: { email: user.email, password: data.password },
  });
  expect(login.ok()).toBeTruthy();
  return (await login.json()).token as string;
}

test('notification settings persist through profile API', async ({ request }) => {
  const data = await runtime();
  const token = await tokenFor(request, data, 'primary');
  const update = await request.put(`${data.apiURL}/users/profile`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      notificationSettings: {
        follows: true,
        likes: false,
        comments: true,
        messages: false,
        tips: true,
      },
    },
  });
  expect(update.ok()).toBeTruthy();
  const me = await request.get(`${data.apiURL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const settings = (await me.json()).user.notificationSettings;
  expect(settings.likes).toBe(false);
  expect(settings.messages).toBe(false);
});

test('creator earnings report gross, platform fees and net totals', async ({ request }) => {
  const data = await runtime();
  const token = await tokenFor(request, data, 'creator');
  const res = await request.get(`${data.apiURL}/creator/earnings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.stats.totalGrossTips).toBeDefined();
  expect(body.stats.totalPlatformFees).toBeDefined();
  expect(body.stats.totalEarnings).toBeDefined();
  expect(body.stats.totalTips).toBeGreaterThanOrEqual(0);
});