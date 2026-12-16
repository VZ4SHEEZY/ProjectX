import { test, expect, runtime, LOGIN_IDENTIFIER_PLACEHOLDER, LOGIN_PASSWORD_PLACEHOLDER } from './fixtures';

test('zodiac birth date assigns faction through signup UI and locks leave', async ({ monitoredPage: page }, testInfo) => {
  const data = await runtime();
  const suffix = `${data.runId}z${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  await page.goto('/');
  await page.getByRole('button', { name: 'INITIALIZE' }).click();
  await page.getByPlaceholder(/letters, numbers/i).fill(`zodiac_${suffix}`);
  await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(`zodiac_${suffix}@example.invalid`);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill('ephemeral-password');
  await page.getByLabel('Birth date').fill('2000-01-25');
  await expect(page.getByTestId('zodiac-faction-preview')).toContainText('Quantum Veil');
  await page.getByRole('button', { name: 'CREATE NODE' }).click();
  await expect(page.getByText('ACCESS GRANTED')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('faction-reveal-assigned')).toContainText('QUANTUM VEIL', { timeout: 15_000 });
  await page.getByRole('button', { name: 'ENTER THE NETWORK' }).click();
  await expect(page.getByTestId('first-run-profile-setup')).toBeVisible({ timeout: 10_000 });
  await page.getByLabel('Display name').fill('Zodiac Tester');
  await page.getByLabel('Bio').fill('Assigned via Aquarius at signup.');
  await page.getByRole('button', { name: 'SAVE & DISCOVER' }).click();
  await expect(page.getByRole('heading', { name: 'EXPLORE' })).toBeVisible({ timeout: 15_000 });

  await page.goto('/factions/quantum_veil');
  await expect(page.getByTestId('faction-assignment-locked')).toBeVisible({ timeout: 20_000 });
});

test('independent signup skips faction reveal and allows join later', async ({ monitoredPage: page }, testInfo) => {
  const data = await runtime();
  const suffix = `${data.runId}i${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  await page.goto('/');
  await page.getByRole('button', { name: 'INITIALIZE' }).click();
  await page.getByPlaceholder(/letters, numbers/i).fill(`indie_${suffix}`);
  await page.getByPlaceholder(LOGIN_IDENTIFIER_PLACEHOLDER).fill(`indie_${suffix}@example.invalid`);
  await page.getByPlaceholder(LOGIN_PASSWORD_PLACEHOLDER).fill('ephemeral-password');
  await page.getByLabel('Register as independent').check();
  await page.getByRole('button', { name: 'CREATE NODE' }).click();
  await expect(page.getByText('ACCESS GRANTED')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('first-run-profile-setup')).toBeVisible({ timeout: 10_000 });
  await expect(page.getByTestId('faction-reveal-assigned')).toHaveCount(0);
});

test('duplicate register attempt shows email or username conflict', async ({ monitoredPage: page, request }, testInfo) => {
  const data = await runtime();
  const suffix = `${data.runId}dup${testInfo.project.name.startsWith('mobile') ? 'm' : 'd'}`;
  const email = `dup_${suffix}@example.invalid`;
  const body = { username: `dup_${suffix}`, email, password: 'ephemeral-password', independent: true };
  const first = await request.post(`${data.apiURL}/auth/register`, { data: body });
  expect(first.status()).toBe(201);
  const second = await request.post(`${data.apiURL}/auth/register`, { data: body });
  expect(second.status()).toBe(400);
});