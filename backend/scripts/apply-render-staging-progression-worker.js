#!/usr/bin/env node
'use strict';
/**
 * Enable bounded non-financial live progression on staging API only.
 * Does not resume the dedicated worker service, enable payments, or touch production.
 */
const fs = require('fs');
const path = require('path');
const policy = require('../progression/policies/release-3-production-candidate-v1');
const { cli: persistPolicy } = require('./progression-policy');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const RENDER_KEY = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();

async function stagingMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${RENDER_KEY}` },
  });
  const rows = await res.json();
  const uri = rows.find(row => row.envVar?.key === 'MONGODB_URI')?.envVar?.value;
  if (!uri || !uri.includes('cyberdope_staging')) throw new Error('Staging MONGODB_URI not attested from Render');
  return uri;
}

async function putEnv(key, value) {
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars/${encodeURIComponent(key)}`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ value: String(value) }),
  });
  if (!res.ok) throw new Error(`put ${key} failed ${res.status}`);
}

async function ensurePolicyArtifact() {
  process.env.MONGODB_URI = await stagingMongoUri();
  process.env.PROGRESSION_POLICY_TARGET = 'staging';
  process.env.CONFIRM_PROGRESSION_POLICY_PERSIST = 'APPLY:staging';
  const artifactPath = path.join(__dirname, '../progression/policies/release-3-production-candidate-v1.js');
  return persistPolicy([
    '--apply',
    '--artifact', artifactPath,
    '--target', 'staging',
    '--policy-id', policy.policyId,
    '--version', policy.version,
    '--artifact-digest', policy.artifactDigest,
  ]);
}

async function main() {
  const policyResult = await ensurePolicyArtifact();
  const vars = {
    NODE_ENV: 'staging',
    CYBERDOPE_STAGING_PROGRESSION_LIVE: 'true',
    PROGRESSION_OPERATIONS_ENABLED: 'true',
    PROGRESSION_SHADOW_WORKER_ENABLED: 'true',
    PROGRESSION_LIVE_PIPELINE_ENABLED: 'true',
    PROGRESSION_REBUILD_SCHEDULER_ENABLED: 'false',
    PROGRESSION_PROCESSING_MODE: 'normal',
    PROGRESSION_POLICY_ID: policy.policyId,
    PROGRESSION_POLICY_VERSION: policy.version,
    PROGRESSION_POLICY_ARTIFACT_DIGEST: policy.artifactDigest,
    PROGRESSION_WORKER_POLL_MS: '8000',
    PROGRESSION_WORKER_BATCH_SIZE: '8',
    PROGRESSION_WORKER_CONCURRENCY: '1',
    PROGRESSION_WORKER_MAX_ATTEMPTS: '6',
    PAYMENT_EXECUTION_ENABLED: 'false',
    PROGRESSION_EMERGENCY_PAUSE: 'false',
    USER_FACING_PROGRESSION_ENABLED: 'true',
    PROGRESSION_ROLLOUT_STAGE: '4',
  };
  for (const [key, value] of Object.entries(vars)) await putEnv(key, value);
  const trigger = await fetch(`https://api.render.com/v1/services/${SERVICE}/deploys`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${RENDER_KEY}`, 'Content-Type': 'application/json' },
    body: '{}',
  });
  const dep = await trigger.json();
  console.log(JSON.stringify({
    ok: true,
    service: SERVICE,
    policy: policyResult,
    envKeysUpdated: Object.keys(vars),
    deployId: dep.id,
  }, null, 2));
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });