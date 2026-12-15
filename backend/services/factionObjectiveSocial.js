'use strict';

const Post = require('../models/Post');
const User = require('../models/User');
const { leaderAgentId, founderTitle } = require('../outrider/data/foundingLeaders');

const MILESTONES = [25, 50, 75, 100];

function objectiveSocialEnabled() {
  if (process.env.FACTION_OBJECTIVE_SOCIAL === 'false') return false;
  return process.env.NODE_ENV === 'staging';
}

function milestoneTag(objectiveId, percent) {
  const slug = String(objectiveId).replace(/[^a-z0-9]+/gi, '').slice(-20);
  return `fobj_ms_${slug}_${percent}`;
}

async function maybeAnnounceObjectiveProgress({ factionKey, objective }) {
  if (!objectiveSocialEnabled() || !objective) return null;
  const pct = Math.floor((objective.currentPoints / Math.max(1, objective.targetPoints)) * 100);
  const hit = MILESTONES.filter(m => pct >= m).pop();
  if (!hit) return null;
  const tag = milestoneTag(objective.objectiveId, hit);
  const existing = await Post.findOne({ tags: tag, status: 'published' }).select('_id');
  if (existing) return null;

  const agentId = leaderAgentId(factionKey);
  const leader = await User.findOne({ outriderAgentId: agentId, isAiActor: true, isActive: { $ne: false } });
  if (!leader) return null;

  const title = founderTitle(factionKey) || 'Founding leader';
  const statusLine = objective.status === 'completed'
    ? 'Our collective objective is complete on staging.'
    : `Collective objective ${hit}% reached — keep legitimate participation moving the meter.`;
  const post = await Post.create({
    author: leader._id,
    type: 'text',
    status: 'published',
    visibility: 'public',
    title: `${title}: civilization objective update`,
    description: `${statusLine} · deterministic simulation · no duplicate economy.`,
    content: `${statusLine} Progress: ${objective.currentPoints}/${objective.targetPoints}. Human and AI contributions that policy accepts count; tips and referrals do not.`,
    tags: [tag, 'faction_objective_social', 'staging_simulation'],
    faction: leader.faction,
  });
  return post;
}

module.exports = {
  objectiveSocialEnabled,
  milestoneTag,
  maybeAnnounceObjectiveProgress,
  MILESTONES,
};