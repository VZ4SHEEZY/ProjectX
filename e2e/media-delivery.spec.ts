import { test, expect, login } from './fixtures';

test('SFW image storage, private owner rendering, authorization and deletion work', async ({ monitoredPage: page, request }) => {
  const { data } = await login(page);
  const token = await page.evaluate(() => localStorage.getItem('cdToken'));
  const headers = { Authorization: `Bearer ${token}` };
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64');
  const uploaded = await request.post(`${data.apiURL}/upload/image-gridfs`, { headers, multipart: { title: 'Browser authorized media', image: { name: 'image.png', mimeType: 'image/png', buffer: image } } });
  expect(uploaded.status()).toBe(201);
  const file = (await uploaded.json()).data;
  const url = new URL(file.url, data.apiURL).toString();
  try {
    expect((await request.get(url)).status()).toBe(200);
    expect((await request.put(`${data.apiURL}/users/profile`, { headers, data: { profilePrivacy: 'private', isPrivate: true } })).ok()).toBeTruthy();
    expect((await request.get(url)).status()).toBe(403);
    expect((await request.get(url, { headers })).status()).toBe(200);
    await page.goto('/profile');
    const photo = page.locator('img[alt="Browser authorized media"]').first();
    await expect(photo).toBeVisible();
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1);
    await expect(photo).toHaveAttribute('src', /^blob:/);
    expect((await request.delete(url, { headers })).status()).toBe(200);
    expect((await request.get(url, { headers })).status()).toBe(404);
  } finally {
    await request.delete(url, { headers });
    await request.put(`${data.apiURL}/users/profile`, { headers, data: { profilePrivacy: 'public', isPrivate: false } });
  }
});
