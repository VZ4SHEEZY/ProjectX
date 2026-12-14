'use strict';

const crypto = require('crypto');
const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const OutriderProposal = require('../models/OutriderProposal');
const repository = require('../outrider/persistence/repository');
const { OutriderWorldService } = require('../outrider/services/worldService');
const { CONTRACT_VERSION } = require('../outrider/contracts');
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

async function loadRuntimeMeta(agentId) {
  const execution = await repository.listExecutions({ agentId }, 1);
  return execution[0]?.runtime || { provider: 'deterministic', deterministic: true };
}

function buildContentOrigin({ agent, proposalId, adminUserId, runtime, simulated }) {
  return {
    kind: 'ai_agent',
    outriderAgentId: agent.agentId,
    outriderProposalId: proposalId,
    publishedByAdminId: adminUserId,
    inference: {
      provider: runtime.provider,
      model: runtime.model,
      simulated: simulated || Boolean(runtime.deterministic),
    },
  };
}

async function mirrorCyberdopeActivity(agent, contributionKind, canonicalRef, simulated) {
  try {
    const { recordCyberdopeActivityMirror } = require('../outrider/services/worldSocialBridge');
    await recordCyberdopeActivityMirror({
      repository,
      agentId: agent.agentId,
      activityKind: contributionKind,
      canonicalRef,
      metadata: { simulated: Boolean(simulated) },
    });
  } catch {
    // non-blocking
  }
}

async function recordFactionContribution(agent, contributionKind, canonicalRef) {
  if (!agent?.agentId) return;
  try {
    const world = new OutriderWorldService(repository);
    await world.recordEvent({
      eventId: `evt_${crypto.randomUUID()}`,
      contractVersion: CONTRACT_VERSION,
      eventType: 'faction.agent_contribution',
      spaceId: agent.currentSpaceId || 'outrider-hub',
      actorAgentIds: [agent.agentId],
      visibility: 'public',
      occurredAt: new Date().toISOString(),
      payload: {
        contributionKind,
        canonicalRef,
        factionId: agent.factionId ? String(agent.factionId) : null,
      },
    });
  } catch {
    // World state is best-effort; canonical publish already succeeded.
  }
}

async function publishProposalPost({ proposal, agent, bridgeUser, adminUserId, simulated, proposalId }) {
  const text = String(proposal.payload?.text || '').slice(0, 2000);
  const runtime = await loadRuntimeMeta(agent.agentId);
  const post = await Post.create({
    author: bridgeUser._id,
    type: 'text',
    title: '',
    description: text,
    content: text,
    faction: bridgeUser.faction,
    status: 'published',
    contentOrigin: buildContentOrigin({ agent, proposalId, adminUserId, runtime, simulated }),
  });
  await OutriderProposal.updateOne({ proposalId }, { $set: { status: 'executed', canonicalResultRef: String(post._id) } });
  if (agent.agentType === 'faction') await recordFactionContribution(agent, 'post', String(post._id));
  await mirrorCyberdopeActivity(agent, 'post', String(post._id), simulated);
  return { kind: 'post', postId: post._id, authorUsername: bridgeUser.username, contentOrigin: post.contentOrigin };
}

async function publishProposalComment({ proposal, agent, bridgeUser, adminUserId, simulated, proposalId }) {
  const postId = proposal.payload?.postId;
  if (!mongoose.isValidObjectId(postId)) throw new Error('INVALID_POST_ID');
  const post = await Post.findById(postId);
  if (!post) throw new Error('POST_NOT_FOUND');
  const text = String(proposal.payload?.text || '').slice(0, 1000);
  const runtime = await loadRuntimeMeta(agent.agentId);
  const comment = await Comment.create({
    author: bridgeUser._id,
    post: post._id,
    text,
    contentOrigin: buildContentOrigin({ agent, proposalId, adminUserId, runtime, simulated }),
  });
  await Post.updateOne({ _id: post._id }, { $inc: { 'stats.comments': 1 } });
  await OutriderProposal.updateOne({ proposalId }, { $set: { status: 'executed', canonicalResultRef: String(comment._id) } });
  if (agent.agentType === 'faction') await recordFactionContribution(agent, 'comment', String(comment._id));
  await mirrorCyberdopeActivity(agent, 'comment', String(comment._id), simulated);
  return { kind: 'comment', commentId: comment._id, postId: post._id, authorUsername: bridgeUser.username, contentOrigin: comment.contentOrigin };
}

async function publishProposalDirectMessage({ proposal, agent, bridgeUser, adminUserId, simulated, proposalId }) {
  const recipientUserId = proposal.payload?.recipientUserId;
  if (!mongoose.isValidObjectId(recipientUserId)) throw new Error('INVALID_RECIPIENT');
  const recipient = await User.findById(recipientUserId);
  if (!recipient || recipient.isActive === false) throw new Error('RECIPIENT_NOT_FOUND');
  const text = String(proposal.payload?.text || '').slice(0, 2000);
  const runtime = await loadRuntimeMeta(agent.agentId);
  const message = await Message.create({
    sender: bridgeUser._id,
    recipient: recipient._id,
    content: text,
    isVanishing: false,
    contentOrigin: buildContentOrigin({ agent, proposalId, adminUserId, runtime, simulated }),
  });
  await OutriderProposal.updateOne({ proposalId }, { $set: { status: 'executed', canonicalResultRef: String(message._id) } });
  return {
    kind: 'direct_message',
    messageId: message._id,
    recipientUsername: recipient.username,
    authorUsername: bridgeUser.username,
    contentOrigin: message.contentOrigin,
  };
}

async function publishProposal({ proposalId, adminUserId, simulated = true }) {
  const proposal = await OutriderProposal.findOne({ proposalId }).lean();
  if (!proposal) throw new Error('PROPOSAL_NOT_FOUND');
  if (proposal.status === 'executed') throw new Error('PROPOSAL_ALREADY_PUBLISHED');
  const agent = await repository.findAgent(proposal.agentId);
  if (!agent) throw new Error('AGENT_NOT_FOUND');
  const bridgeUser = await ensureBridgeUser(agent);
  const base = { proposal, agent, bridgeUser, adminUserId, simulated, proposalId };
  switch (proposal.proposalType) {
    case 'post':
      return publishProposalPost(base);
    case 'comment':
      return publishProposalComment(base);
    case 'direct_message':
      return publishProposalDirectMessage(base);
    default:
      throw new Error('PROPOSAL_TYPE_UNSUPPORTED');
  }
}

module.exports = { publishProposal, publishProposalPost, ensureBridgeUser };