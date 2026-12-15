#!/usr/bin/env node
'use strict';
/**
 * Seed staging progression demo checkpoints and optional QA earnings creator.
 * Requires QA_E2E_SECRET in environment (never log it).
 */
const fs = require('fs');
const path = require('path');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const CRED_DIR = path.join(process.env.HOME, '.local/state/cybot/staging-credentials');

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

async function qa(method, route, body) {
  const SECRET = await resolveQaSecret();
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

const { waitForStagingApiReady } = require('./lib/staging-api-wake');

async function main() {
  const wake = await waitForStagingApiReady({ apiOrigin: API });
  if (!wake.ready) throw new Error('Staging API did not become ready (hibernate/wake or edge rate limit)');

  const progression = await qa('POST', '/api/qa/progression-demo', {
    usernames: ['qa_review52_primary'],
    factionNames: ['Neon Wraith', 'Nova Rift', 'Obsidian Pact'],
  });
  const earnings = await qa('POST', '/api/qa/earnings-creator', { runId: 'phase3' });
  const warSeason = await qa('POST', '/api/qa/war-season-demo', {});

  const out = {
    ok: progression.status === 201 && earnings.status === 201 && warSeason.status === 201,
    api: API,
    progression: { status: progression.status, personal: progression.body.personal?.length, factions: progression.body.factions?.length },
    earningsCreator: earnings.status === 201
      ? { username: earnings.body.username, email: earnings.body.email, id: earnings.body.id }
      : { status: earnings.status, error: earnings.body.error },
    warSeason: { status: warSeason.status, seasonId: warSeason.body.seasonId },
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