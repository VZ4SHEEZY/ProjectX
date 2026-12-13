#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const CRED_DIR = path.join(process.env.HOME, '.local/state/cybot/staging-credentials');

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

async function main() {
  await fetch(`${API}/api/health`, { signal: AbortSignal.timeout(120_000) });
  const secret = await resolveQaSecret();
  const body = {};
  const hashFile = path.join(CRED_DIR, 'vz4sheezy-production-password.bcrypt');
  if (fs.existsSync(hashFile)) body.passwordHash = fs.readFileSync(hashFile, 'utf8').trim();

  const res = await fetch(`${API}/api/qa/platform-owner-bootstrap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': secret },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (result.credentials?.password) {
    fs.mkdirSync(CRED_DIR, { recursive: true, mode: 0o700 });
    const credPath = path.join(CRED_DIR, 'vz4sheezy-staging-admin.json');
    fs.writeFileSync(credPath, JSON.stringify({
      username: result.credentials.username,
      email: result.owner?.id ? result.credentials.username : undefined,
      password: result.credentials.password,
      ownerId: result.owner?.id,
      createdAt: new Date().toISOString(),
      note: 'Staging-only admin login; production password unchanged unless passwordHash import used',
    }, null, 2), { mode: 0o600 });
    result.credentialsFile = credPath;
    delete result.credentials.password;
  }
  console.log(JSON.stringify({ status: res.status, ...result }, null, 2));
  if (!result.ok) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });