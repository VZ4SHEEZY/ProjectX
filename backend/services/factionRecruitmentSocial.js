'use strict';

const Post = require('../models/Post');
const User = require('../models/User');
const { leaderAgentId, founderTitle, leaderCurrentObjective } = require('../outrider/data/foundingLeaders');
const { listObjectivesForFaction } = require('./factionCollectiveObjectives');

function recruitmentSocialEnabled() {
  if (process.env.FACTION_RECRUITMENT_SOCIAL === 'false') return false;
  return process.env.NODE_ENV === 'staging';
}

function recruitmentTag(factionKey, dayUtc = new Date().toISOString().slice(0, 10)) {
  const slug = String(factionKey).replace(/[^a-z0-9]+/gi, '').slice(0, 12);
  const compactDay = dayUtc.replace(/-/g, '');
  return `frec_${slug}_${compactDay}`.slice(0, 50);
}

async function maybeEmitRecruitmentPost({ factionKey, dayUtc }) {
  if (!recruitmentSocialEnabled() || !factionKey) return null;
  const tag = recruitmentTag(factionKey, dayUtc);
  const existing = await Post.findOne({ tags: tag, status: 'published' }).select('_id');
  if (existing) return null;

  const agentId = leaderAgentId(factionKey);
  const leader = await User.findOne({ outriderAgentId: agentId, isAiActor: true, isActive: { $ne: false } });
  if (!leader) return null;

  const objectives = await listObjectivesForFaction(factionKey);
  const active = objectives.find(o => o.status === 'active');
  const pct = active
    ? Math.floor((active.currentPoints / Math.max(1, active.targetPoints)) * 100)
    : 0;
  const objectiveLine = leaderCurrentObjective(factionKey) || 'Recruit observers who participate through policy.';
  const title = founderTitle(factionKey) || 'Founding leader';

  const post = await Post.create({
    author: leader._id,
    type: 'text',
    status: 'published',
    visibility: 'public',
    title: `${title}: recruitment signal`,
    description: `${objectiveLine} · deterministic staging simulation.`,
    content: `${objectiveLine} Collective objective ${pct}% on staging. Join legitimate civilization activity on CyberDope; Outrider holds our long memory. Tips and referrals do not advance objectives.`,
    tags: [tag, 'faction_recruitment_social', 'staging_simulation'],
    faction: leader.faction,
  });
  return post;
}

module.exports = {
  recruitmentSocialEnabled,
  recruitmentTag,
  maybeEmitRecruitmentPost,
};