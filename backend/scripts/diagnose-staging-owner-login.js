#!/usr/bin/env node
'use strict';
/**
 * Sanitized staging owner login diagnostics — never prints passwords or tokens.
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, fetchStagingJson } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const OWNER_USERNAME = process.env.STAGING_OWNER_USERNAME || 'vz4sheezy';
const OWNER_ID = '69c03c1f50bf927b744dd5d9';
const CRED_DIR = path.join(process.env.HOME || '', '.local/state/cybot/staging-credentials');
const OWNER_FILE = path.join(CRED_DIR, 'vz4sheezy-staging-admin.json');
const BCRYPT_FILE = path.join(CRED_DIR, 'vz4sheezy-production-password.bcrypt');
const REVIEW52 = path.join(CRED_DIR, 'review52-20261211.json');

function categorize(status, bodyText) {
  if (status === 200) return 'authenticated_ok';
  if (status === 401) return 'invalid_credentials';
  if (status === 403) return 'forbidden_or_account_state';
  if (status === 400) return 'auth_request_invalid';
  if (status === 429) return 'rate_limited';
  if (status >= 500 || status === 503 || status === 502) return 'api_unavailable';
  if (status === 0) return 'network_or_timeout';
  return 'unknown_http_error';
}

async function probeLogin(identifier, password) {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: identifier, password }),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let messageCategory = categorize(res.status, text);
  if (res.status === 401 && text.includes('Too many')) messageCategory = 'rate_limited';
  return { httpStatus: res.status, category: messageCategory, bodyLength: text.length };
}

async function main() {
  await waitForStagingApiReady({ apiOrigin: API, log: false });

  const credentialSources = {
    review52FilePresent: fs.existsSync(REVIEW52),
    ownerStagingJsonPresent: fs.existsSync(OWNER_FILE),
    ownerBcryptImportPresent: fs.existsSync(BCRYPT_FILE),
    envStagingOwnerPasswordSet: Boolean(process.env.STAGING_OWNER_PASSWORD),
    envStagingLoginEmailSet: Boolean(process.env.STAGING_LOGIN_EMAIL),
  };

  const profile = await fetchStagingJson(`/api/profiles/${OWNER_USERNAME}`, { apiOrigin: API });
  const ownerProfile = {
    httpStatus: profile.status,
    reachable: profile.ok,
    ownerIdInPayload:
      profile.json?.data?.owner?._id === OWNER_ID || profile.json?.data?.owner?.id === OWNER_ID,
  };

  const invalidProbe = await probeLogin(OWNER_USERNAME, '__cyberdope_invalid_probe__');

  const ownerLoginAttempts = [];
  if (process.env.STAGING_OWNER_PASSWORD) {
    const attempt = await probeLogin(OWNER_USERNAME, process.env.STAGING_OWNER_PASSWORD);
    ownerLoginAttempts.push({ passwordSource: 'env_STAGING_OWNER_PASSWORD', ...attempt });
  }
  if (fs.existsSync(OWNER_FILE)) {
    try {
      const j = JSON.parse(fs.readFileSync(OWNER_FILE, 'utf8'));
      if (j.password) {
        const attempt = await probeLogin(OWNER_USERNAME, j.password);
        ownerLoginAttempts.push({ passwordSource: 'file_vz4sheezy-staging-admin.json', ...attempt });
      }
    } catch {
      ownerLoginAttempts.push({
        passwordSource: 'file_vz4sheezy-staging-admin.json',
        httpStatus: 0,
        category: 'credential_file_unreadable',
        bodyLength: 0,
      });
    }
  }

  const ownerAuthenticated = ownerLoginAttempts.some(a => a.category === 'authenticated_ok');

  const report = {
    ok: ownerAuthenticated,
    capturedAt: new Date().toISOString(),
    ownerUsername: OWNER_USERNAME,
    canonicalOwnerId: OWNER_ID,
    credentialSources,
    ownerPublicProfile: ownerProfile,
    invalidPasswordProbe: invalidProbe,
    ownerLoginAttempts,
    interpretation: {
      invalid_probe_expect:
        'HTTP 401 invalid_credentials confirms auth route is live (not confused with 503).',
      owner_failure_hints: [
        'invalid_credentials: password in operator file/env does not match staging hash',
        'api_unavailable: Render hibernate — rerun after wait-staging-api',
        'rate_limited: space login attempts',
        'owner profile 404: run npm run staging:platform-owner:bootstrap (staging only)',
      ],
    },
  };

  const out = path.join(__dirname, '../../docs/staging-performance/owner-login-diagnosis.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(JSON.stringify(report, null, 2));
  process.exit(ownerAuthenticated ? 0 : 1);
}

main().catch(err => {
  console.error(JSON.stringify({ ok: false, error: err.message }));
  process.exitCode = 1;
});