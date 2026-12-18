'use strict';
/**
 * Render free-tier web services hibernate when idle. Wake failures surface as HTTP 503
 * with `x-render-routing: hibernate-wake-error` (empty body). Burst polling triggers
 * Cloudflare 429 — use spaced probes only.
 */
const DEFAULT_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function probeHealth(apiOrigin = DEFAULT_API, timeoutMs = 90_000) {
  const t0 = Date.now();
  const res = await fetch(`${apiOrigin.replace(/\/$/, '')}/api/health`, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  const routing = res.headers.get('x-render-routing');
  const body = await res.text();
  return {
    ok: res.ok,
    status: res.status,
    durationMs: Date.now() - t0,
    routing,
    bodyLength: body.length,
    revision: (() => {
      try { return JSON.parse(body).revision; } catch { return null; }
    })(),
  };
}

/**
 * @param {object} opts
 * @param {string} [opts.apiOrigin]
 * @param {number} [opts.maxAttempts] default 24 (~4 min at 10s spacing)
 * @param {number} [opts.intervalMs] default 10_000
 * @param {boolean} [opts.log] default true
 */
async function waitForStagingApiReady(opts = {}) {
  const apiOrigin = opts.apiOrigin || DEFAULT_API;
  const maxAttempts = opts.maxAttempts ?? 24;
  const intervalMs = opts.intervalMs ?? 10_000;
  const log = opts.log !== false;
  const attempts = [];

  for (let i = 1; i <= maxAttempts; i += 1) {
    let row;
    try {
      row = await probeHealth(apiOrigin);
    } catch (err) {
      row = { ok: false, status: 0, durationMs: 0, routing: null, error: err.message };
    }
    attempts.push({ attempt: i, ...row });
    if (log) {
      console.error(
        `[staging-wake] attempt=${i} status=${row.status} ms=${row.durationMs} routing=${row.routing || '—'}`
      );
    }
    if (row.ok && row.status === 200) {
      return { ready: true, attempts, apiOrigin };
    }
    if (i < maxAttempts) await sleep(intervalMs);
  }
  return { ready: false, attempts, apiOrigin };
}

/**
 * Fetch JSON from staging with wake/retry on Render hibernate (503) and transient 5xx.
 * Root cause for bundled verify flakes: bare fetch throws before retry loops run.
 */
async function fetchStagingJson(pathOrUrl, opts = {}) {
  const apiOrigin = (opts.apiOrigin || DEFAULT_API).replace(/\/$/, '');
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${apiOrigin}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
  const maxAttempts = opts.maxAttempts ?? 8;
  const intervalMs = opts.intervalMs ?? 12_000;
  const timeoutMs = opts.timeoutMs ?? 120_000;
  let last = { status: 0, routing: null, error: null };

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: opts.headers,
      });
      last = { status: res.status, routing: res.headers.get('x-render-routing'), error: null };
      if (res.ok) {
        return { ok: true, status: res.status, json: await res.json(), attempts: attempt, routing: last.routing };
      }
      if ([502, 503, 504].includes(res.status) || last.routing === 'hibernate-wake-error') {
        if (attempt < maxAttempts) {
          await waitForStagingApiReady({ apiOrigin, log: false, maxAttempts: 4, intervalMs: 10_000 });
          await sleep(intervalMs);
          continue;
        }
      }
      const text = await res.text();
      throw new Error(`staging_fetch_${res.status}:${text.slice(0, 120)}`);
    } catch (err) {
      last.error = err.message;
      if (attempt >= maxAttempts) break;
      await waitForStagingApiReady({ apiOrigin, log: false, maxAttempts: 3, intervalMs: 10_000 });
      await sleep(intervalMs);
    }
  }
  return { ok: false, status: last.status, routing: last.routing, error: last.error, attempts: maxAttempts };
}

module.exports = { DEFAULT_API, probeHealth, waitForStagingApiReady, fetchStagingJson };