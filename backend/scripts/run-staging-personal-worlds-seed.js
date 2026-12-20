#!/usr/bin/env node
'use strict';

const path = require('path');
const fs = require('fs');
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function resolveQaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  return rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
}

async function main() {
  await waitForStagingApiReady({ apiOrigin: API, log: true });
  const secret = await resolveQaSecret();
  const res = await fetch(`${API}/api/qa/personal-worlds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': secret },
    body: '{}',
    signal: AbortSignal.timeout(180_000),
  });
  const body = await res.json().catch(() => ({}));
  console.log(JSON.stringify({ ok: res.ok, status: res.status, ...body }, null, 2));
  if (!res.ok) process.exitCode = 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});