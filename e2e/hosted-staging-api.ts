import type { APIRequestContext, APIResponse } from '@playwright/test';

export const HOSTED_STAGING_API =
  process.env.HOSTED_STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Retry hosted staging API calls when Render rate limiting returns 429. */
export async function stagingApiRequest(
  request: APIRequestContext,
  method: 'GET' | 'POST',
  path: string,
  options?: {
    data?: Record<string, unknown>;
    headers?: Record<string, string>;
    attempts?: number;
  },
): Promise<APIResponse> {
  const attempts = options?.attempts ?? 8;
  let last: APIResponse | undefined;
  for (let i = 0; i < attempts; i += 1) {
    last =
      method === 'GET'
        ? await request.get(`${HOSTED_STAGING_API}${path}`, { headers: options?.headers })
        : await request.post(`${HOSTED_STAGING_API}${path}`, {
            data: options?.data,
            headers: options?.headers,
          });
    if (last.status() !== 429) return last;
    await sleep(1500 * (i + 1));
  }
  return last!;
}

export async function stagingApiLogin(
  request: APIRequestContext,
  identifier: string,
  password: string,
): Promise<{ token: string; response: APIResponse }> {
  const bodyVariants = [
    identifier.includes('@') ? { email: identifier, password } : { username: identifier, password },
    { email: identifier, password },
    { username: identifier, password },
  ];
  const seen = new Set<string>();
  let last: APIResponse | undefined;
  for (const data of bodyVariants) {
    const key = JSON.stringify(data);
    if (seen.has(key)) continue;
    seen.add(key);
    const res = await stagingApiRequest(request, 'POST', '/api/auth/login', { data });
    last = res;
    if (res.ok()) {
      const json = await res.json();
      const token = String(json.token || '');
      if (token) return { token, response: res };
    }
    if (res.status() !== 429 && res.status() !== 401) break;
  }
  return { token: '', response: last! };
}