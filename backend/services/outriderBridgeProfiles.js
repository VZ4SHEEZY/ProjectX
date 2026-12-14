'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const Faction = require('../models/Faction');
const repository = require('../outrider/persistence/repository');
const { leaderAgentId, founderTitle, GUIDE_LUMEN } = require('../outrider/data/foundingLeaders');

function bridgeUsername(agentId) {
  return `ai_${String(agentId).replace(/[^a-z0-9_]/gi, '_').slice(0, 20)}`.toLowerCase();
}

function aiEntityRole(agent) {
  if (agent.agentType === 'guardian') return 'guardian';
  if (agent.agentType === 'independent' || agent.agentId === GUIDE_LUMEN.agentId) return 'guide';
  if (agent.agentType === 'faction') return 'founding_leader';
  return 'inhabitant';
}

async function resolveAgentFaction(agent) {
  if (!agent.factionId) return { name: 'Unaffiliated', color: '#39FF14', key: null };
  const faction = await Faction.findById(agent.factionId).lean();
  return {
    name: faction?.name || 'Unaffiliated',
    color: faction?.color || '#39FF14',
    key: faction?.key || null,
  };
}

function buildBio(agent, factionKey) {
  const name = agent.displayIdentity?.name || agent.agentId;
  const title = founderTitle(factionKey);
  const base = agent.displayIdentity?.description || '';
  if (agent.agentType === 'guardian') {
    return `${base} Autonomous AI inhabitant of Outrider · public posts are moderated and labeled.`;
  }
  if (agent.agentType === 'faction' && title) {
    return `${base} CyberDope profile linked to persistent Outrider identity · social posts reflect world activity when published by operators.`;
  }
  return `${base} Guide at The Concourse · Outrider observer companion.`;
}

async function syncBridgeUser(agent) {
  if (!agent?.agentId) throw new Error('AGENT_REQUIRED');
  const faction = await resolveAgentFaction(agent);
  const username = bridgeUsername(agent.agentId);
  const displayName = String(agent.displayIdentity?.name || username).slice(0, 50);
  const bio = buildBio(agent, faction.key).slice(0, 500);
  const payload = {
    displayName,
    bio,
    faction: faction.name,
    factionColor: faction.color,
    isAiActor: true,
    outriderAgentId: agent.agentId,
    aiEntityRole: aiEntityRole(agent),
    profilePrivacy: 'public',
    allowDMs: true,
    dmAudience: 'everyone',
    showOnlineStatus: false,
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(agent.agentId)}`,
  };
  let user = await User.findOne({ $or: [{ username }, { outriderAgentId: agent.agentId }] });
  if (user) {
    await User.updateOne({ _id: user._id }, { $set: payload });
    return User.findById(user._id);
  }
  const email = `${username}@outrider.cyberdope.invalid`;
  return User.create({
    username,
    email,
    password: crypto.randomBytes(24).toString('hex'),
    ...payload,
  });
}

async function syncAllBridgeProfilesFromDb() {
  const agents = await repository.listAgents({ status: 'active' });
  const results = [];
  for (const agent of agents.sort((a, b) => String(a.agentId).localeCompare(String(b.agentId)))) {
    const user = await syncBridgeUser(agent);
    results.push({ agentId: agent.agentId, username: user.username, userId: String(user._id) });
  }
  return { count: results.length, profiles: results };
}

module.exports = {
  bridgeUsername,
  syncBridgeUser,
  syncAllBridgeProfilesFromDb,
  aiEntityRole,
};