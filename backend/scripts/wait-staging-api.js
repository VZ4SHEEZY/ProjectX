#!/usr/bin/env node
'use strict';
const { waitForStagingApiReady } = require('./lib/staging-api-wake');
waitForStagingApiReady({ maxAttempts: Number(process.env.STAGING_WAKE_ATTEMPTS || 15), intervalMs: 10_000 })
  .then(r => process.exit(r.ready ? 0 : 1))
  .catch(() => process.exit(1));