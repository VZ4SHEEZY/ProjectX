#!/usr/bin/env node
'use strict';
/** Re-seed qa_review52_* on staging and refresh operator credentials file (mode 600). */
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const CRED_PATH = path.join(process.env.HOME, '.local/state/cybot/staging-credentials/review52-20261211.json');

async function resolveQaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  return rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
}

const { waitForStagingApiReady } = require('./lib/staging-api-wake');

async function main() {
  const wake = await waitForStagingApiReady({ apiOrigin: API });
  if (!wake.ready) throw new Error('Staging API did not become ready (hibernate/wake or edge rate limit)');
  const secret = await resolveQaSecret();
  const forceReseed = process.env.REVIEW52_FORCE_RESEED === '1';
  const res = await fetch(`${API}/api/qa/seed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': secret },
    body: JSON.stringify({ runId: 'review52', forceReseed }),
  });
  const body = await res.json();
  if (body.preserved) {
    console.log(JSON.stringify({
      ok: true,
      preserved: true,
      status: res.status,
      credentialsFile: CRED_PATH,
      primary: body.users?.find(u => u.role === 'primary'),
      note: 'Existing review52 password unchanged; see operator credentials file on Bob.',
    }, null, 2));
    return;
  }
  if (res.status !== 201 || !body.password) {
    console.error(JSON.stringify({ ok: false, status: res.status, body }));
    process.exitCode = 1;
    return;
  }
  const primary = body.users.find(u => u.role === 'primary');
  const payload = {
    runId: 'review52',
    password: body.password,
    users: body.users,
    postId: body.postId,
    certification: body.certification,
    createdAt: new Date().toISOString(),
    stagingFrontend: 'https://cyberdope-staging.vercel.app',
    stagingApi: API,
    loginHint: 'Use LINK_IN on /auth with username qa_review52_primary and password field below',
    primaryLogin: { email: primary?.email, username: primary?.username },
  };
  fs.mkdirSync(path.dirname(CRED_PATH), { recursive: true, mode: 0o700 });
  fs.writeFileSync(CRED_PATH, JSON.stringify(payload, null, 2), { mode: 0o600 });
  console.log(JSON.stringify({ ok: true, status: res.status, credentialsFile: CRED_PATH, primary: payload.primaryLogin }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });