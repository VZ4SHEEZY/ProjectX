'use strict';

const repository = require('../persistence/repository');
const { createModelAdapter } = require('../runtime/modelAdapter');
const { AgentRuntime } = require('../runtime/agentRuntime');
const { GlassGateway } = require('./glassGateway');
const { OutriderWorldService } = require('./worldService');
const { CyberdopeGlassAdapter } = require('../adapters/cyberdopeReadAdapter');
const {
  PendingProposalService,
  CommentProposalService,
  DirectMessageProposalService,
} = require('../adapters/pendingProposalService');
const { getRuntimeControl } = require('./runtimeControl');
const crypto = require('crypto');

function buildRuntime(config) {
  const repo = repository;
  const worldService = new OutriderWorldService(repo);
  const gateway = new GlassGateway({
    repository: repo,
    cyberdopeAdapter: new CyberdopeGlassAdapter({
      postProposalService: new PendingProposalService(repo),
      commentProposalService: new CommentProposalService(repo),
      directMessageProposalService: new DirectMessageProposalService(repo),
    }),
    config,
  });
  return new AgentRuntime({
    repository: repo,
    worldService,
    glassGateway: gateway,
    modelAdapter: createModelAdapter(config),
    config,
  });
}

async function runSchedulerTick(config) {
  if (!config.enabled || !config.runtimeEnabled || !config.schedulerEnabled) {
    return { ok: false, reason: 'scheduler_disabled' };
  }
  const control = await getRuntimeControl();
  if (control.schedulerPaused || control.emergencyPaused) {
    return { ok: false, reason: 'scheduler_paused' };
  }
  const agents = await repository.listAgents({ status: 'active', agentType: 'faction' });
  if (!agents.length) return { ok: false, reason: 'no_agents' };
  const slice = agents
    .sort((a, b) => String(a.agentId).localeCompare(String(b.agentId)))
    .slice(0, config.maxAgentsPerRun)
    .map(a => a.agentId);
  const runtime = buildRuntime(config);
  const runId = `sched_${crypto.randomUUID()}`;
  const result = await runtime.run({ runId, agentIds: slice, tick: Date.now() });
  return { ok: true, runId, agentIds: slice, result };
}

module.exports = { runSchedulerTick, buildRuntime };