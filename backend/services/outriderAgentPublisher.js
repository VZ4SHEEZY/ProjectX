'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const Post = require('../models/Post');
const OutriderProposal = require('../models/OutriderProposal');
const repository = require('../outrider/persistence/repository');
const Faction = require('../models/Faction');

async function resolveAgentFaction(agent) {
  if (!agent.factionId) return { name: 'Unaffiliated', color: '#39FF14' };
  const faction = await Faction.findById(agent.factionId).lean();
  return { name: faction?.name || 'Unaffiliated', color: faction?.color || '#39FF14' };
}

async function ensureBridgeUser(agent) {
  const faction = await resolveAgentFaction(agent);
  const username = `ai_${String(agent.agentId).replace(/[^a-z0-9_]/gi, '_').slice(0, 20)}`.toLowerCase();
  let user = await User.findOne({ username });
  if (user) return user;
  const email = `${username}@outrider.cyberdope.invalid`;
  user = await User.create({
    username,
    email,
    password: crypto.randomBytes(24).toString('hex'),
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(agent.agentId)}`,
    faction: faction.name,
    factionColor: faction.color,
    bio: `Autonomous Outrider agent: ${agent.displayIdentity?.name || agent.agentId}`,
    isAiActor: true,
    profilePrivacy: 'public',
  });
  return user;
}

async function publishProposalPost({ proposalId, adminUserId, simulated = true }) {
  const proposal = await OutriderProposal.findOne({ proposalId }).lean();
  if (!proposal) throw new Error('PROPOSAL_NOT_FOUND');
  if (proposal.status === 'executed') throw new Error('PROPOSAL_ALREADY_PUBLISHED');
  const agent = await repository.findAgent(proposal.agentId);
  if (!agent) throw new Error('AGENT_NOT_FOUND');
  const bridgeUser = await ensureBridgeUser(agent);
  const text = String(proposal.payload?.text || '').slice(0, 2000);
  const execution = await repository.listExecutions({ agentId: agent.agentId }, 1);
  const runtime = execution[0]?.runtime || { provider: 'deterministic', deterministic: true };
  const post = await Post.create({
    author: bridgeUser._id,
    type: 'text',
    title: '',
    description: text,
    content: text,
    faction: bridgeUser.faction,
    status: 'published',
    contentOrigin: {
      kind: 'ai_agent',
      outriderAgentId: agent.agentId,
      outriderProposalId: proposalId,
      publishedByAdminId: adminUserId,
      inference: {
        provider: runtime.provider,
        model: runtime.model,
        simulated: simulated || Boolean(runtime.deterministic),
      },
    },
  });
  await OutriderProposal.updateOne({ proposalId }, { $set: { status: 'executed', canonicalResultRef: String(post._id) } });
  return { postId: post._id, authorUsername: bridgeUser.username, contentOrigin: post.contentOrigin };
}

module.exports = { publishProposalPost, ensureBridgeUser };