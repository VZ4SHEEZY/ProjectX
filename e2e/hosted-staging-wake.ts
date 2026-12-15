const stagingApi = process.env.HOSTED_STAGING_API || 'https://cyberdope-api-staging.onrender.com';

/** Space probes to avoid Cloudflare 429 during Render free-tier wake. */
export async function wakeHostedStagingApi(
  request: import('@playwright/test').APIRequestContext,
  opts: { maxAttempts?: number; intervalMs?: number } = {},
) {
  const maxAttempts = opts.maxAttempts ?? 18;
  const intervalMs = opts.intervalMs ?? 10_000;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const res = await request.get(`${stagingApi}/api/health`, { timeout: 90_000 });
    const routing = res.headers()['x-render-routing'];
    if (res.ok()) return { ready: true, attempt, status: res.status() };
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, routing?.includes('hibernate') ? intervalMs : Math.min(intervalMs, 3000)));
    }
  }
  return { ready: false };
}