#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function qaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch(`https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  return rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
}

async function main() {
  const { waitForStagingApiReady } = require('./lib/staging-api-wake');
  const wake = await waitForStagingApiReady({ maxAttempts: 15, intervalMs: 10000 });
  if (!wake.ready) throw new Error('Staging API not ready');
  const secret = await qaSecret();
  if (!secret) throw new Error('QA_E2E_SECRET unavailable');
  const res = await fetch(`${API}/api/qa/ai-social-anchor`, {
    method: 'POST',
    headers: { 'x-qa-e2e-secret': secret, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`anchor seed failed HTTP ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
  console.log(JSON.stringify({ ok: true, status: res.status, ...body }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });