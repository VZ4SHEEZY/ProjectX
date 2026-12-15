#!/usr/bin/env node
'use strict';
/**
 * Idempotent cyberdope_v1_demo seed on hosted staging (Discover / Explore population).
 * Requires QA_E2E_SECRET in env or Render API key — never log the secret.
 */
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const DATASET_ID = process.env.STAGING_DEMO_DATASET_ID || 'cyberdope_v1_demo';
const PRESERVE = process.env.STAGING_DEMO_PRESERVE_USER || 'qa_review52_primary';

async function resolveQaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKeyPath = path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key');
  if (!fs.existsSync(renderKeyPath)) throw new Error('QA_E2E_SECRET or Render API key required');
  const renderKey = fs.readFileSync(renderKeyPath, 'utf8').trim();
  const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  const value = rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
  if (!value) throw new Error('QA_E2E_SECRET not found on staging service');
  return value;
}

const { waitForStagingApiReady } = require('./lib/staging-api-wake');

async function main() {
  const wake = await waitForStagingApiReady({ apiOrigin: API });
  if (!wake.ready) throw new Error('Staging API did not become ready (hibernate/wake or edge rate limit)');
  const secret = await resolveQaSecret();
  const res = await fetch(`${API}/api/qa/demo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': secret },
    body: JSON.stringify({ datasetId: DATASET_ID, preserveReviewUsername: PRESERVE }),
    signal: AbortSignal.timeout(180_000),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text.slice(0, 240) }; }
  const out = {
    ok: res.ok,
    status: res.status,
    datasetId: DATASET_ID,
    summary: body.summary || body.message || body.error,
    posts: body.postsCreated ?? body.posts,
    users: body.usersCreated ?? body.users,
  };
  console.log(JSON.stringify(out, null, 2));
  if (!out.ok) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });