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
  let agents = await repository.listAgents({ status: 'active', agentType: 'faction' });
  if (config.stagingLeaderAllowlist?.length) {
    const allowed = new Set(config.stagingLeaderAllowlist);
    agents = agents.filter(a => allowed.has(a.agentId));
  }
  if (!agents.length) return { ok: false, reason: 'no_agents' };
  const slice = agents
    .sort((a, b) => String(a.agentId).localeCompare(String(b.agentId)))
    .slice(0, config.maxAgentsPerRun)
    .map(a => a.agentId);
  const runtime = buildRuntime(config);
  const runId = `sched_${crypto.randomUUID()}`;
  const result = await runtime.run({ runId, agentIds: slice, tick: Date.now() });
  if (process.env.NODE_ENV === 'staging') {
    const Faction = require('../../models/Faction');
    const { maybeEmitRecruitmentPost } = require('../../services/factionRecruitmentSocial');
    const { recordFactionContribution } = require('../../services/outriderAgentPublisher');
    const { recordCyberdopeActivityMirror } = require('./worldSocialBridge');
    for (const agentId of slice) {
      const agent = await repository.findAgent(agentId);
      if (agent?.agentType !== 'faction' || !agent.factionId) continue;
      const faction = await Faction.findById(agent.factionId).select('key').lean();
      if (faction?.key) {
        await maybeEmitRecruitmentPost({ factionKey: faction.key }).catch(() => {});
        const tickRef = `scheduler_tick:${runId}:${agentId}`;
        await recordFactionContribution(agent, 'scheduler_tick', tickRef).catch(() => {});
        await recordCyberdopeActivityMirror({
          repository,
          agentId: agent.agentId,
          activityKind: 'scheduler.autonomous_tick',
          canonicalRef: tickRef,
          metadata: { simulated: true, factionKey: faction.key },
        }).catch(() => {});
      }
    }
  }
  return { ok: true, runId, agentIds: slice, result };
}

module.exports = { runSchedulerTick, buildRuntime };