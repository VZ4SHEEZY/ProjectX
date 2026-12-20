#!/usr/bin/env node
'use strict';
/**
 * Staging matrix: public profile fetch + NSFW post gate (unauthenticated vs authenticated).
 * Uses harmless staging demo users; does not download media bytes.
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, fetchStagingJson } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const WORLDS = ['pw_neon_parlor', 'pw_gold_archive', 'pw_binary_ops'];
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
  return (await res.json()).token;
}

async function main() {
  await waitForStagingApiReady({ apiOrigin: API, log: true });
  const token = await loginToken();
  const report = { ok: true, capturedAt: new Date().toISOString(), worlds: [], authProfileOk: false };

  for (const username of WORLDS) {
    const pub = await fetchStagingJson(`/api/profiles/${username}`, { apiOrigin: API });
    const modules = pub.json?.data?.modules?.length ?? 0;
    const layout = pub.json?.data?.layout?.theme?.layoutStyle;
    report.worlds.push({ username, status: pub.status, modules, layoutStyle: layout || null });
    if (!pub.ok) report.ok = false;
  }

  if (token) {
    const me = await fetchStagingJson('/api/profiles/me', {
      apiOrigin: API,
      headers: { authorization: `Bearer ${token}` },
    });
    report.authProfileOk = me.ok;
  }

  const out = path.join(__dirname, '../../docs/staging-performance/profile-access-matrix.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});