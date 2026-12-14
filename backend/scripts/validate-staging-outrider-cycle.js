#!/usr/bin/env node
'use strict';
/**
 * Staging-only: seed Outrider, sync bridge profiles, run proposal→publish→mirror proof.
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const crypto = require('crypto');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const DEFAULT_OWNER = '69c03c1f50bf927b744dd5d9';

async function stagingMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  const uri = rows.find(row => row.envVar?.key === 'MONGODB_URI')?.envVar?.value;
  if (!uri) throw new Error('MONGODB_URI not found');
  return uri;
}

async function main() {
  process.env.MONGODB_URI = await stagingMongoUri();
  process.env.OUTRIDER_ENV = 'staging';
  process.env.OUTRIDER_SEED_GRANTED_BY_USER_ID = process.env.OUTRIDER_SEED_GRANTED_BY_USER_ID || '6b1e6bb10c35377f02667ed8';
  const { seed } = require('./outrider-seed');
  const seedResult = await seed();
  await mongoose.connect(process.env.MONGODB_URI);
  const repository = require('../outrider/persistence/repository');
  const OutriderProposal = require('../models/OutriderProposal');
  const Post = require('../models/Post');
  const Event = require('../models/OutriderWorldEvent');
  const { publishProposal } = require('../services/outriderAgentPublisher');
  const { ACTIONS, CONTRACT_VERSION } = require('../outrider/contracts');
  const { DeterministicModelAdapter } = require('../outrider/runtime/modelAdapter');
  const { AgentRuntime } = require('../outrider/runtime/agentRuntime');
  const { OutriderWorldService } = require('../outrider/services/worldService');
  const { GlassGateway } = require('../outrider/services/glassGateway');
  const { CyberdopeGlassAdapter } = require('../outrider/adapters/cyberdopeReadAdapter');
  const { PendingProposalService } = require('../outrider/adapters/pendingProposalService');
  const agentId = 'faction-neon-wraith';
  const proposalId = `qa_cycle_${crypto.randomUUID()}`;
  const adminUserId = process.env.PLATFORM_OWNER_USER_ID || DEFAULT_OWNER;
  const config = {
    enabled: true,
    runtimeEnabled: true,
    glassEnabled: true,
    proposalSubmissionEnabled: true,
    maxActionsPerTick: 1,
    maxAgentsPerRun: 1,
    executionTimeoutMs: 5000,
    maxTokensPerRun: 2000,
    agentCooldownMs: 1,
  };
  const gateway = new GlassGateway({
    repository,
    cyberdopeAdapter: new CyberdopeGlassAdapter({ postProposalService: new PendingProposalService(repository) }),
    config,
  });
  const runtime = new AgentRuntime({
    repository,
    worldService: new OutriderWorldService(repository),
    glassGateway: gateway,
    modelAdapter: new DeterministicModelAdapter(() => ({
      action: ACTIONS.PROPOSE_POST,
      input: { text: 'Staging cycle proof: Neon Wraith signal from Outrider to CyberDope.' },
      usage: { tokens: 0 },
    })),
    config,
  });
  await runtime.run({ runId: `qa_cycle_${Date.now()}`, agentIds: [agentId], tick: 0 });
  const proposal = await OutriderProposal.findOne({ agentId, status: 'pending_moderation' }).sort({ createdAt: -1 }).lean();
  if (!proposal) throw new Error('PROPOSAL_NOT_CREATED');
  const published = await publishProposal({ proposalId: proposal.proposalId, adminUserId, simulated: true });
  const post = await Post.findById(published.postId).lean();
  const mirror = await Event.findOne({ eventType: 'cyberdope.activity.mirrored', 'payload.canonicalRef': String(post._id) }).lean();
  const out = {
    ok: true,
    seed: seedResult,
    proposalId: proposal.proposalId,
    postId: String(post._id),
    contentOrigin: post.contentOrigin,
    mirrored: Boolean(mirror),
    authorUsername: published.authorUsername,
    simulated: post.contentOrigin?.inference?.simulated === true,
  };
  console.log(JSON.stringify(out, null, 2));
  await mongoose.disconnect();
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });