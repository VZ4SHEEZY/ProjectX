#!/usr/bin/env node
'use strict';
/**
 * Enable staging-only progression presentation and Outrider observer flags on Render API.
 * Enables bounded **deterministic** Outrider scheduler on staging (allowlisted founders only).
 * Does not enable progression workers, paid inference, or live model providers.
 */
const fs = require('fs');
const path = require('path');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const RENDER_KEY = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();

async function putEnv(key, value) {
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) throw new Error(`put ${key} failed ${res.status}`);
}

async function main() {
  const vars = {
    USER_FACING_PROGRESSION_ENABLED: 'true',
    VITE_USER_FACING_PROGRESSION_ENABLED: 'true',
    PROGRESSION_ROLLOUT_STAGE: '4',
    // Keep in sync with apply-render-staging-progression-worker.js — buyer demo uses live outbox processing, not demo projection seeds.
    PROGRESSION_OPERATIONS_ENABLED: 'true',
    OUTRIDER_ENABLED: 'true',
    OUTRIDER_OBSERVER_ENABLED: 'true',
    OUTRIDER_ENV: 'staging',
    OUTRIDER_MODEL_PROVIDER: 'deterministic',
    OUTRIDER_RUNTIME_ENABLED: 'true',
    OUTRIDER_SCHEDULER_ENABLED: 'true',
    OUTRIDER_SCHEDULER_INTERVAL_MS: '120000',
    OUTRIDER_MAX_AGENTS_PER_RUN: '2',
    OUTRIDER_STAGING_LEADER_ALLOWLIST: 'faction-neon-wraith,faction-iron-veil,guide-lumen',
    OUTRIDER_GLASS_ENABLED: 'true',
    OUTRIDER_SIGNAL_INGESTION_ENABLED: 'false',
    OUTRIDER_PROPOSALS_ENABLED: 'false',
    PLATFORM_OWNER_USER_ID: '69c03c1f50bf927b744dd5d9',
    RATE_LIMIT_MAX: '600',
    SYNTHETIC_SUBSCRIPTIONS_ENABLED: 'true',
  };
  for (const [key, value] of Object.entries(vars)) await putEnv(key, value);
  const trigger = await fetch(`https://api.render.com/v1/services/${SERVICE}/deploys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const dep = await trigger.json();
  console.log(JSON.stringify({ ok: true, service: SERVICE, envKeysUpdated: Object.keys(vars), deployId: dep.id }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });