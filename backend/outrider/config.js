'use strict';

function enabled(value) { return value === 'true'; }
function positiveInt(value, fallback) { const parsed = Number.parseInt(value, 10); return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback; }

function outriderConfig(env = process.env) {
  return Object.freeze({
    enabled: enabled(env.OUTRIDER_ENABLED),
    glassEnabled: enabled(env.OUTRIDER_GLASS_ENABLED),
    signalIngestionEnabled: enabled(env.OUTRIDER_SIGNAL_INGESTION_ENABLED),
    proposalSubmissionEnabled: enabled(env.OUTRIDER_PROPOSALS_ENABLED),
    runtimeEnabled: enabled(env.OUTRIDER_RUNTIME_ENABLED),
    observerEnabled: enabled(env.OUTRIDER_OBSERVER_ENABLED),
    modelProvider: env.OUTRIDER_MODEL_PROVIDER || 'deterministic',
    modelName: env.OUTRIDER_MODEL_NAME || 'claude-haiku-4-5-20251001',
    trustedSignalProducer: env.OUTRIDER_TRUSTED_SIGNAL_PRODUCER || 'cyberdope-staging',
    maxActionsPerTick: positiveInt(env.OUTRIDER_MAX_ACTIONS_PER_TICK, 1),
    maxAgentsPerRun: positiveInt(env.OUTRIDER_MAX_AGENTS_PER_RUN, 4),
    executionTimeoutMs: positiveInt(env.OUTRIDER_EXECUTION_TIMEOUT_MS, 5000),
    maxTokensPerRun: positiveInt(env.OUTRIDER_MAX_TOKENS_PER_RUN, 2000),
    agentCooldownMs: positiveInt(env.OUTRIDER_AGENT_COOLDOWN_MS, 1000),
    schedulerEnabled: enabled(env.OUTRIDER_SCHEDULER_ENABLED),
    schedulerIntervalMs: positiveInt(env.OUTRIDER_SCHEDULER_INTERVAL_MS, 60_000),
    inferenceConcurrency: positiveInt(env.OUTRIDER_INFERENCE_CONCURRENCY, 2),
    inferenceMaxPerMinute: positiveInt(env.OUTRIDER_INFERENCE_MAX_PER_MINUTE, 30),
    inferenceHttpUrl: env.OUTRIDER_INFERENCE_HTTP_URL || '',
    inferenceHttpApiKey: env.OUTRIDER_INFERENCE_HTTP_API_KEY || '',
    liveDemoMode: enabled(env.OUTRIDER_LIVE_DEMO_MODE),
    stagingLeaderAllowlist: String(env.OUTRIDER_STAGING_LEADER_ALLOWLIST || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean),
  });
}

module.exports = { outriderConfig };
