'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  stagingLiveWorkerGateOpen,
  resolveApiShadowWorkerStart,
} = require('../progression/operations/api-worker');

const POLICY_DIGEST = 'sha256:b752ca969438383504a483227c0fd7f9a9b9bb69819b8bed4cbad8d86874d08b';

function stagingEnv(overrides = {}) {
  return {
    NODE_ENV: 'staging',
    CYBERDOPE_STAGING_PROGRESSION_LIVE: 'true',
    PROGRESSION_OPERATIONS_ENABLED: 'true',
    PROGRESSION_SHADOW_WORKER_ENABLED: 'true',
    PROGRESSION_LIVE_PIPELINE_ENABLED: 'true',
    PROGRESSION_POLICY_ID: 'cyberdope-release-3-progression',
    PROGRESSION_POLICY_VERSION: '2026-09-release-3-v1',
    PROGRESSION_POLICY_ARTIFACT_DIGEST: POLICY_DIGEST,
    PROGRESSION_PROCESSING_MODE: 'normal',
    PAYMENT_EXECUTION_ENABLED: 'false',
    ...overrides,
  };
}

test('staging live gate rejects production and missing explicit approval', () => {
  assert.equal(stagingLiveWorkerGateOpen(stagingEnv()), true);
  assert.equal(stagingLiveWorkerGateOpen(stagingEnv({ NODE_ENV: 'production' })), false);
  assert.equal(stagingLiveWorkerGateOpen(stagingEnv({ CYBERDOPE_STAGING_PROGRESSION_LIVE: 'false' })), false);
  assert.equal(stagingLiveWorkerGateOpen(stagingEnv({ PAYMENT_EXECUTION_ENABLED: 'true' })), false);
  assert.equal(stagingLiveWorkerGateOpen(stagingEnv({ PROGRESSION_EMERGENCY_PAUSE: 'true' })), false);
});

test('live pipeline start requires staging gate and policy identity', () => {
  const resolved = resolveApiShadowWorkerStart(stagingEnv());
  assert.equal(resolved.start, true);
  assert.equal(resolved.mode, 'live');
  assert.equal(resolved.options.policyIdentity.artifactDigest, POLICY_DIGEST);

  const blocked = resolveApiShadowWorkerStart(stagingEnv({ CYBERDOPE_STAGING_PROGRESSION_LIVE: undefined }));
  assert.equal(blocked.start, false);
  assert.equal(blocked.reason, 'live_pipeline_requires_staging_gate');
});

test('operations disabled never starts worker', () => {
  const resolved = resolveApiShadowWorkerStart(stagingEnv({ PROGRESSION_OPERATIONS_ENABLED: 'false' }));
  assert.equal(resolved.start, false);
  assert.equal(resolved.reason, 'worker_disabled');
});