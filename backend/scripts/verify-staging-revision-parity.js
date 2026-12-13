#!/usr/bin/env node
'use strict';
const { execFileSync } = require('node:child_process');

const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const local = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

async function main() {
  const [fe, api] = await Promise.all([
    fetch(`${FE}/build-meta.json`).then(r => r.json()),
    fetch(`${API}/api/health`).then(r => r.json()),
  ]);
  const feRev = String(fe.revision || '').slice(0, 7);
  const apiRev = String(api.revision || '').slice(0, 7);
  const local7 = local.slice(0, 7);
  const ok = feRev === apiRev && apiRev === local7;
  console.log(JSON.stringify({ ok, local, fe: fe.revision, api: api.revision, feUrl: FE, apiUrl: API }, null, 2));
  if (!ok) process.exitCode = 1;
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });