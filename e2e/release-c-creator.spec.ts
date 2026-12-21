import { test, expect, login, runtime, LOGIN_IDENTIFIER_PLACEHOLDER, LOGIN_PASSWORD_PLACEHOLDER } from './fixtures';
test('Creator Studio activates the existing identity and survives refresh without fake analytics', async ({ monitoredPage: page }, testInfo) => {
  test.setTimeout(120_000);
  const data = await runtime();
  const name = `rc_${data.runId}_${Date.now().toString(36).slice(-6)}_${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  let email = `${name}@example.invalid`;
  const password = 'ReleaseCBrowserPass42';
  let registration = await page.request.post(`${data.apiURL}/auth/register`, { data: { username: name, email, password, independent: true } });
  if (registration.status() === 400) {
    const retryName = `${name}_r`;
    registration = await page.request.post(`${data.apiURL}/auth/register`, {
      data: { username: retryName, email: `${retryName}@example.invalid`, password, independent: true },
    });
    if (registration.ok()) {
      email = `${retryName}@example.invalid`;
    }
  }
  expect(registration.status()).toBe(201);
  await page.goto('/');
  await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(email);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill(password);
  await page.getByRole('button', { name: 'ESTABLISH LINK' }).click();
  await expect(page.getByTitle('Notifications')).toBeVisible({ timeout: 30_000 });
  const marker = `Release C browser content ${testInfo.project.name}`;
  const created = await page.evaluate(async ({ apiURL, marker }) => { const response = await fetch(`${apiURL}/posts`, { method: 'POST', headers: { Authorization: `Bearer ${localStorage.getItem('cdToken')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'text', content: marker }) }); return response.status; }, { apiURL: (await runtime()).apiURL, marker });
  expect(created).toBe(201);
  await page.goto('/creator');
  await expect(page.getByRole('heading', { name: 'Creator Studio', exact: true })).toBeVisible({
    timeout: 60_000,
  });
  const activate = page.getByRole('button', { name: 'Activate Creator Mode', exact: true });
  await expect(activate).toBeVisible();
  await activate.click();
  await expect(page.getByRole('heading', { name: 'Audience overview' })).toBeVisible();
  await expect(page.getByText('Reach and impression analytics are not available', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Monetization settings' })).toBeVisible();
  const rowFor = (text: string) => page.locator('article').filter({ hasText: text }).first();
  const row = rowFor(marker);
  await expect(row).toBeVisible({ timeout: 30_000 });
  await row.getByRole('button', { name: 'Quick edit', exact: true }).click();
  await page.getByLabel('Content title').fill(`${marker} edited`);
  await page.getByLabel('Content text').fill(`${marker} edited text`);
  await page.getByRole('button', { name: 'Save content', exact: true }).click();
  await expect(rowFor(`${marker} edited`)).toContainText(`${marker} edited`);
  const editedRow = rowFor(`${marker} edited`);
  const statusToggle = editedRow.getByTestId('creator-status-toggle');
  await expect(statusToggle).toHaveText('Archive', { timeout: 15_000 });
  const archivePut = page.waitForResponse(
    res => res.request().method() === 'PUT' && res.url().includes('/api/posts/') && res.status() === 200,
  );
  await statusToggle.click();
  await archivePut;
  await expect(editedRow).toContainText('· archived ·', { timeout: 30_000 });
  await expect(statusToggle).toHaveText('Publish', { timeout: 15_000 });
  await expect(statusToggle).toBeEnabled({ timeout: 30_000 });
  const publishPut = page.waitForResponse(
    res => res.request().method() === 'PUT' && res.url().includes('/api/posts/') && res.status() === 200,
  );
  await statusToggle.click();
  await publishPut;
  await expect(editedRow).toContainText('· published ·', { timeout: 30_000 });
  await expect(statusToggle).toHaveText('Archive', { timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Content library' })).toBeVisible();
  await expect(rowFor(`${marker} edited`)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto('/profile'); await expect(page.getByTestId('faction-contribution')).toContainText('Unaffiliated · Independent');
  await page.goto('/creators'); await expect(page.getByRole('heading', { name: 'Discover creators' })).toBeVisible();
});
test('ordinary accounts cannot read moderation queues and verification stays unavailable', async ({ monitoredPage: page }) => {
  await login(page);
  const results = await page.evaluate(async apiURL => {
    const headers = { Authorization: `Bearer ${localStorage.getItem('cdToken')}` };
    const queue = await fetch(`${apiURL}/moderation/queue`, { headers });
    const age = await (await fetch(`${apiURL}/age-verification/status`, { headers })).json();
    const config = await (await fetch(`${apiURL}/tips/contract/status`, { headers })).json();
    return { queue: queue.status, age: age.verification.age.verified, chain: config.contract.chainId, payments: config.contract.paymentExecutionEnabled };
  }, (await runtime()).apiURL || 'http://127.0.0.1:5001/api');
  expect(results).toEqual({ queue: 403, age: false, chain: 84532, payments: false });
});
