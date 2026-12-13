#!/usr/bin/env node
'use strict';
/**
 * Seed staging progression demo checkpoints and optional QA earnings creator.
 * Requires QA_E2E_SECRET in environment (never log it).
 */
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const SECRET = process.env.QA_E2E_SECRET;
const CRED_DIR = path.join(process.env.HOME, '.local/state/cybot/staging-credentials');

async function qa(method, route, body) {
  if (!SECRET) throw new Error('QA_E2E_SECRET required');
  const res = await fetch(`${API}${route}`, {
    method,
    headers: { 'Content-Type': 'application/json', 'x-qa-e2e-secret': SECRET },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { status: res.status, body: json };
}

async function main() {
  await fetch(`${API}/api/health`, { signal: AbortSignal.timeout(120_000) });

  const progression = await qa('POST', '/api/qa/progression-demo', {
    usernames: ['qa_review52_primary'],
    factionNames: ['Neon Wraith', 'Nova Rift', 'Obsidian Pact'],
  });
  const earnings = await qa('POST', '/api/qa/earnings-creator', { runId: 'phase3' });

  const out = {
    ok: progression.status === 201 && earnings.status === 201,
    api: API,
    progression: { status: progression.status, personal: progression.body.personal?.length, factions: progression.body.factions?.length },
    earningsCreator: earnings.status === 201
      ? { username: earnings.body.username, email: earnings.body.email, id: earnings.body.id }
      : { status: earnings.status, error: earnings.body.error },
  };

  if (earnings.status === 201 && earnings.body.password) {
    fs.mkdirSync(CRED_DIR, { recursive: true, mode: 0o700 });
    const credPath = path.join(CRED_DIR, 'qa-phase3-earnings-creator.json');
    fs.writeFileSync(credPath, JSON.stringify({
      username: earnings.body.username,
      email: earnings.body.email,
      password: earnings.body.password,
      createdAt: new Date().toISOString(),
      note: 'Creator Studio earnings UI — staging only',
    }, null, 2), { mode: 0o600 });
    out.credentialsFile = credPath;
  }

  console.log(JSON.stringify(out, null, 2));
  if (!out.ok) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });