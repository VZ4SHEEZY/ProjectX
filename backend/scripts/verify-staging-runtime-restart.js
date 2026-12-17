#!/usr/bin/env node
'use strict';
/**
 * Staging: API remains healthy across wake/retry (simulates cold start recovery).
 * Does not restart production or wipe data.
 */
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

const STAGING_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function health() {
  const res = await fetch(`${STAGING_API}/api/health`, { signal: AbortSignal.timeout(120_000) });
  return res.json();
}

async function main() {
  await waitForStagingApiReady({ baseUrl: STAGING_API, attempts: 4, delayMs: 12_000 });
  const first = await health();
  await new Promise(r => setTimeout(r, 5_000));
  const second = await health();
  const ok = first.status === 'OK' && second.status === 'OK' && first.revision === second.revision;
  console.log(JSON.stringify({
    ok,
    revision: first.revision,
    environment: first.environment,
    restartStability: first.revision === second.revision ? 'stable_revision' : 'revision_changed',
  }, null, 2));
  process.exitCode = ok ? 0 : 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});