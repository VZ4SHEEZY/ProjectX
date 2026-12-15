#!/usr/bin/env node
'use strict';
/** Ensure cyberdope_v1_demo exists without replace (additive upsert). */
const path = require('path');
const fs = require('fs');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const DATASET_ID = process.env.STAGING_DEMO_DATASET_ID || 'cyberdope_v1_demo';
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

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
  const res = await fetch(`${API}/api/qa/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': secret },
    body: JSON.stringify({
      datasetId: DATASET_ID,
      preserveReviewUsername: 'qa_review52_primary',
      replace: false,
    }),
    signal: AbortSignal.timeout(180_000),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 240) }; }
  console.log(JSON.stringify({ ok: res.ok, status: res.status, mode: body.mode, posts: body.posts, creators: body.creators?.length, error: body.error || body.message }, null, 2));
  if (!res.ok) process.exitCode = 1;
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });