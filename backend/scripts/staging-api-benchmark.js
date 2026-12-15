#!/usr/bin/env node
'use strict';
/**
 * Measure staging API readiness, auth, feed, and QA route latency (no secrets logged).
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, probeHealth, DEFAULT_API } = require('./lib/staging-api-wake');

async function resolveQaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKeyPath = path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key');
  const renderKey = fs.readFileSync(renderKeyPath, 'utf8').trim();
  const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  return rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
}

async function timedFetch(label, url, options) {
  const t0 = Date.now();
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(120_000) });
  const durationMs = Date.now() - t0;
  const routing = res.headers.get('x-render-routing');
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = null; }
  return { label, status: res.status, durationMs, routing, json, bodyLength: text.length };
}

async function main() {
  const wake = await waitForStagingApiReady({ log: true });
  const burst = [];
  for (let i = 0; i < 5; i += 1) {
    burst.push(await probeHealth(DEFAULT_API, 60_000));
    await new Promise(r => setTimeout(r, 2000));
  }

  const credPath = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/review52-20261211.json');
  const cred = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const email = cred.users.find(u => u.role === 'primary').email;

  const login = await timedFetch('login', `${DEFAULT_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: cred.password }),
  });
  const token = login.json?.token;
  const feed = token
    ? await timedFetch('feed_foryou', `${DEFAULT_API}/api/posts/feed/foryou?page=1&limit=20`, {
      headers: { authorization: `Bearer ${token}` },
    })
    : { label: 'feed_foryou', status: 0, durationMs: 0, skipped: 'login_failed' };

  let qaDemo = null;
  try {
    const secret = await resolveQaSecret();
    qaDemo = await timedFetch('qa_demo_head', `${DEFAULT_API}/api/qa/demo`, {
      method: 'OPTIONS',
      headers: { 'x-qa-e2e-secret': secret },
    });
  } catch {
    qaDemo = { label: 'qa_demo', error: 'secret_unavailable' };
  }

  const report = {
    generatedAt: new Date().toISOString(),
    wake,
    burstAfterWarm: burst,
    login: { status: login.status, durationMs: login.durationMs, routing: login.routing },
    feed: {
      status: feed.status,
      durationMs: feed.durationMs,
      routing: feed.routing,
      count: feed.json?.count,
      total: feed.json?.total,
    },
    qaProbe: qaDemo,
    diagnosis: {
      renderPlan: 'free (hibernates when idle)',
      hibernateHeader: 'x-render-routing: hibernate-wake-error',
      appHealthExemptFromRateLimit: true,
    },
  };
  console.log(JSON.stringify(report, null, 2));
  if (!wake.ready) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });