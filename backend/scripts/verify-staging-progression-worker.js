#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const STAGING_API = 'https://cyberdope-api-staging.onrender.com';
const REQUIRED = [
  'CYBERDOPE_STAGING_PROGRESSION_LIVE',
  'PROGRESSION_OPERATIONS_ENABLED',
  'PROGRESSION_SHADOW_WORKER_ENABLED',
  'PROGRESSION_LIVE_PIPELINE_ENABLED',
  'PROGRESSION_POLICY_ARTIFACT_DIGEST',
];

async function renderEnv() {
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${RENDER_KEY}` },
  });
  const rows = await res.json();
  const map = Object.fromEntries(rows.map(row => [row.envVar.key, row.envVar.value]));
  return map;
}

async function main() {
  const env = await renderEnv();
  const checks = REQUIRED.map(key => ({
    key,
    ok: env[key] === 'true' || (key === 'PROGRESSION_POLICY_ARTIFACT_DIGEST' && /^sha256:[a-f0-9]{64}$/.test(env[key] || '')),
    value: key.includes('MONGO') ? '[redacted]' : env[key],
  }));
  await waitForStagingApiReady({ baseUrl: STAGING_API });
  const health = await fetch(`${STAGING_API}/api/health`).then(r => r.json());
  console.log(JSON.stringify({
    ok: checks.every(c => c.ok),
    service: SERVICE,
    envChecks: checks,
    health: { revision: health.revision, environment: health.environment },
  }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });