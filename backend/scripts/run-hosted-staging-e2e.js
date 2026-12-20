#!/usr/bin/env node
'use strict';
/**
 * Run hosted-staging Playwright with operator-local credentials (never printed).
 * Overrides STAGING_LOGIN_* / STAGING_OWNER_PASSWORD when review52 + owner files exist.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('node:child_process');

const CRED_DIR = path.join(process.env.HOME || '', '.local/state/cybot/staging-credentials');
const REVIEW52 = path.join(CRED_DIR, 'review52-20261211.json');
const OWNER = path.join(CRED_DIR, 'vz4sheezy-staging-admin.json');

const env = { ...process.env };

function unquote(value) {
  if (typeof value !== 'string') return value;
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  return value;
}

function loadReview52() {
  if (process.env.STAGING_CREDENTIALS_FILE_ONLY === '0' || !fs.existsSync(REVIEW52)) return;
  const j = JSON.parse(fs.readFileSync(REVIEW52, 'utf8'));
  if (j.primaryLogin?.email) env.STAGING_LOGIN_EMAIL = j.primaryLogin.email;
  if (j.password) env.STAGING_LOGIN_PASSWORD = j.password;
}

function loadOwner() {
  if (process.env.STAGING_CREDENTIALS_FILE_ONLY === '0' || !fs.existsSync(OWNER)) return;
  const j = JSON.parse(fs.readFileSync(OWNER, 'utf8'));
  if (j.password) env.STAGING_OWNER_PASSWORD = j.password;
}

loadReview52();
loadOwner();
env.STAGING_LOGIN_EMAIL = unquote(env.STAGING_LOGIN_EMAIL);
env.STAGING_LOGIN_PASSWORD = unquote(env.STAGING_LOGIN_PASSWORD);
env.STAGING_OWNER_PASSWORD = unquote(env.STAGING_OWNER_PASSWORD);

const repoRoot = path.join(__dirname, '..', '..');
const playwrightBin = path.join(repoRoot, 'node_modules', '.bin', 'playwright');
const result = spawnSync(
  playwrightBin,
  ['test', '-c', 'e2e/playwright.hosted-staging.config.ts', ...process.argv.slice(2)],
  { cwd: repoRoot, env, stdio: 'inherit', shell: false },
);

if (result.status === null) {
  console.error('[hosted-staging-e2e] Playwright did not start:', result.error?.message || result.signal);
  process.exit(1);
}
if (result.status !== 0) {
  console.error(`[hosted-staging-e2e] Playwright exited with status ${result.status}`);
}
process.exit(result.status);