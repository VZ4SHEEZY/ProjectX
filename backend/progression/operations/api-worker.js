'use strict';

const {
  dedicatedWorkerEnabled,
  livePipelineEnabled,
  policyIdentity,
  processingScope,
} = require('./config');

/** Staging-only explicit approval for non-financial live progression on the API process. */
function stagingLiveWorkerGateOpen(env = process.env) {
  return (
    env.NODE_ENV === 'staging'
    && env.CYBERDOPE_STAGING_PROGRESSION_LIVE === 'true'
    && env.PAYMENT_EXECUTION_ENABLED !== 'true'
    && env.PROGRESSION_EMERGENCY_PAUSE !== 'true'
  );
}

function resolveApiShadowWorkerStart(env = process.env) {
  if (!dedicatedWorkerEnabled(env)) {
    return { start: false, reason: 'worker_disabled' };
  }

  const options = {
    intervalMs: env.PROGRESSION_WORKER_POLL_MS,
    batchSize: env.PROGRESSION_WORKER_BATCH_SIZE,
    concurrency: env.PROGRESSION_WORKER_CONCURRENCY,
    maxAttempts: env.PROGRESSION_WORKER_MAX_ATTEMPTS,
  };

  if (livePipelineEnabled(env)) {
    if (!stagingLiveWorkerGateOpen(env)) {
      return { start: false, reason: 'live_pipeline_requires_staging_gate' };
    }
    try {
      options.policyIdentity = policyIdentity(env);
      options.processingScope = processingScope(env);
    } catch (error) {
      return { start: false, reason: 'policy_identity_invalid', message: error.message };
    }
  }

  return { start: true, options, mode: livePipelineEnabled(env) ? 'live' : 'append_only' };
}

module.exports = Object.freeze({
  stagingLiveWorkerGateOpen,
  resolveApiShadowWorkerStart,
});