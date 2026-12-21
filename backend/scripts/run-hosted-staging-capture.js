#!/usr/bin/env node
'use strict';
/**
 * Hosted staging screenshot capture with review52 credentials (never printed).
 * Usage: node backend/scripts/run-hosted-staging-capture.js [playwright args...]
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('node:child_process');

const CRED_DIR = path.join(process.env.HOME || '', '.local/state/cybot/staging-credentials');
const REVIEW52 = path.join(CRED_DIR, 'review52-20261211.json');

const env = { ...process.env };

function unquote(value) {
  if (typeof value !== 'string') return value;
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  return value;
}

if (process.env.STAGING_CREDENTIALS_FILE_ONLY !== '0' && fs.existsSync(REVIEW52)) {
  const j = JSON.parse(fs.readFileSync(REVIEW52, 'utf8'));
  if (j.primaryLogin?.email) env.STAGING_LOGIN_EMAIL = j.primaryLogin.email;
  if (j.password) env.STAGING_LOGIN_PASSWORD = j.password;
}

env.STAGING_LOGIN_EMAIL = unquote(env.STAGING_LOGIN_EMAIL);
env.STAGING_LOGIN_PASSWORD = unquote(env.STAGING_LOGIN_PASSWORD);

if (!env.STAGING_LOGIN_EMAIL || !env.STAGING_LOGIN_PASSWORD) {
  console.error('[hosted-staging-capture] Missing STAGING_LOGIN_* and no review52 credential file.');
  process.exit(1);
}

const repoRoot = path.join(__dirname, '..', '..');
const playwrightBin = path.join(repoRoot, 'node_modules', '.bin', 'playwright');
const args = ['test', '-c', 'e2e/playwright.hosted-staging.config.ts', ...process.argv.slice(2)];
const result = spawnSync(playwrightBin, args, { cwd: repoRoot, env, stdio: 'inherit', shell: false });
process.exit(result.status === null ? 1 : result.status);