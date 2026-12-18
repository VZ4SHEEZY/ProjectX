#!/usr/bin/env node
'use strict';
/**
 * Hosted staging feed latency after lean query optimizations (76577d0+).
 * Writes JSON under docs/staging-performance/; does not log secrets.
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, DEFAULT_API } = require('./lib/staging-api-wake');

const SAMPLES = 5;
const OUT_DIR = path.join(__dirname, '..', '..', 'docs', 'staging-performance');

async function timedFeed(token) {
  const t0 = Date.now();
  const res = await fetch(`${DEFAULT_API}/api/posts/feed/foryou?page=1&limit=20`, {
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(120_000),
  });
  const durationMs = Date.now() - t0;
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return {
    status: res.status,
    durationMs,
    routing: res.headers.get('x-render-routing'),
    count: json?.count,
    payloadBytes: text.length,
  };
}

function median(nums) {
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

async function main() {
  const wake = await waitForStagingApiReady({ log: true });
  if (!wake.ready) {
    console.log(JSON.stringify({ ok: false, step: 'wake', wake }, null, 2));
    process.exitCode = 1;
    return;
  }

  const credPath = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/review52-20261211.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const email = cred.users.find((u) => u.role === 'primary').email;
  const loginRes = await fetch(`${DEFAULT_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: cred.password }),
    signal: AbortSignal.timeout(120_000),
  });
  const loginBody = await loginRes.json();
  const token = loginBody?.token;
  if (!token) {
    console.log(JSON.stringify({ ok: false, step: 'login', status: loginRes.status }, null, 2));
    process.exitCode = 1;
    return;
  }

  const samples = [];
  for (let i = 0; i < SAMPLES; i += 1) {
    let sample = await timedFeed(token);
    if (sample.status >= 500) {
      await new Promise((r) => setTimeout(r, 12_000));
      sample = await timedFeed(token);
    }
    samples.push(sample);
    await new Promise((r) => setTimeout(r, 1500));
  }

  const successSamples = samples.filter((s) => s.status === 200);
  const okStatuses = successSamples.length >= Math.ceil(SAMPLES / 2);
  const durations = successSamples.map((s) => s.durationMs);
  const warmTargetMs = Number(process.env.STAGING_FEED_WARM_TARGET_MS || '2000');
  const medianDurationMs = durations.length ? Math.round(median(durations)) : null;
  const meetsWarmTarget = medianDurationMs == null || medianDurationMs <= warmTargetMs;
  const report = {
    ok: okStatuses,
    generatedAt: new Date().toISOString(),
    api: DEFAULT_API,
    route: '/api/posts/feed/foryou?page=1&limit=20',
    optimizationNote: 'lean+select + batched public feed auth',
    warmTargetMs,
    meetsWarmTarget,
    samples,
    medianDurationMs,
    maxDurationMs: durations.length ? Math.max(...durations) : null,
    minDurationMs: durations.length ? Math.min(...durations) : null,
    successSampleCount: successSamples.length,
  };

  await fs.promises.mkdir(OUT_DIR, { recursive: true });
  const outPath = path.join(OUT_DIR, `feed-performance-${report.generatedAt.slice(0, 10)}.json`);
  await fs.promises.writeFile(outPath, `${JSON.stringify(report, null, 2)}\n`);

  console.log(JSON.stringify({ ...report, file: outPath }, null, 2));
  if (!okStatuses) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});