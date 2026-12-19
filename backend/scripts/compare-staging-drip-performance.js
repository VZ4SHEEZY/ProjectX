#!/usr/bin/env node
'use strict';
/**
 * Staging performance snapshot: API for-you latency (Drips-enabled staging build).
 * Frontend render uses hosted Playwright timing; Drips-off baseline is production FE (flag off).
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, fetchStagingJson } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const CRED = path.join(process.env.HOME || '', '.local/state/cybot/staging-credentials/review52-20261211.json');

async function loginToken() {
  if (!fs.existsSync(CRED)) return null;
  const j = JSON.parse(fs.readFileSync(CRED, 'utf8'));
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: j.primaryLogin.email, password: j.password }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.token;
}

async function median(samples) {
  const s = [...samples].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

async function main() {
  const wake = await waitForStagingApiReady({ apiOrigin: API, log: true });
  if (!wake.ready) {
    console.log(JSON.stringify({ ok: false, error: 'api_not_ready' }, null, 2));
    process.exitCode = 1;
    return;
  }
  const token = await loginToken();
  const headers = token ? { authorization: `Bearer ${token}` } : {};
  const apiSamples = [];
  for (let i = 0; i < 5; i += 1) {
    const t0 = Date.now();
    const res = await fetchStagingJson('/api/posts/feed/foryou?page=1&limit=20', { apiOrigin: API, headers });
    if (!res.ok) throw new Error(res.error || 'foryou_fetch_failed');
    apiSamples.push(Date.now() - t0);
  }
  const outDir = path.join(__dirname, '../../docs/staging-performance');
  fs.mkdirSync(outDir, { recursive: true });
  const report = {
    ok: true,
    capturedAt: new Date().toISOString(),
    stagingApi: API,
    dripsOnStaging: true,
    dripsOffBaselineNote:
      'Production FE keeps VITE_DRIPS_MEMORIES_ENABLED=false; compare user-visible shell via loopback build or production /feed (no drip overlay).',
    apiForYouMedianMs: await median(apiSamples),
    apiForYouSamplesMs: apiSamples,
    priorCapture: 'docs/staging-performance/feed-performance-2026-12-19.json',
    hostedFeTimingSpec: 'e2e/hosted-staging-feed-ux-performance.spec.ts',
  };
  const file = path.join(outDir, `drip-performance-${new Date().toISOString().slice(0, 10)}.json`);
  fs.writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify({ ...report, file }, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});