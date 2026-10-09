import { test, expect, login, runtime } from './fixtures';

test('restricted uploads never receive references while verification is unavailable', async ({ monitoredPage: page }) => {
  await login(page);
  const result = await page.evaluate(async apiURL => {
    const headers = { Authorization: `Bearer ${localStorage.getItem('cdToken')}` };
    const responses = [];
    for (const [path, field, mime] of [['video', 'video', 'video/mp4'], ['video-gridfs', 'video', 'video/mp4'], ['image', 'image', 'image/png'], ['image-gridfs', 'image', 'image/png']]) {
      const form = new FormData();
      form.append(field, new Blob(['disposable-media'], { type: mime }), 'media');
      form.append('isNSFW', 'true');
      const response = await fetch(`${apiURL}/upload/${path}`, { method: 'POST', headers, body: form });
      responses.push({ status: response.status, body: await response.json() });
    }
    const verification = await (await fetch(`${apiURL}/age-verification/status`, { headers })).json();
    return { responses, verified: verification.verification.age.verified };
  }, (await runtime()).apiURL);
  expect(result.verified).toBe(false);
  for (const response of result.responses) {
    expect(response.status).toBe(403);
    expect(response.body.code).toBe('AGE_VERIFICATION_REQUIRED');
    expect(response.body.data).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toMatch(/mediaUrl|thumbnailUrl|publicId|fileId/);
  }
  await page.goto('/creator');
  await expect(page.getByRole('heading', { name: 'Creator Studio', exact: true })).toBeVisible();
});
