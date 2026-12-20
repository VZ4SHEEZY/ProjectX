'use strict';

const express = require('express');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const ProgressionProjection = require('../models/ProgressionProjection');
const Post = require('../models/Post');
const User = require('../models/User');
const { leaderAgentId, founderTitle, leaderCurrentObjective } = require('../outrider/data/foundingLeaders');
const Announcement = require('../models/Announcement');
const { optionalAuth, protect } = require('../middleware/auth');
const { joinFaction, leaveFaction } = require('../services/factionMembershipActions');
const { publicUserProjection, canViewPost, canViewProfile } = require('../services/accessPolicy');
const { findIdentity } = require('../services/factionCatalog');
const { buildFactionCivilizationStandings } = require('../services/factionCivilizationStandings');
const { resolveWarSeason } = require('../services/factionWarSeason');
const { buildSeasonPresentation } = require('../services/factionWarSeasonScoring');
const { listPublicDiplomacy, diplomacyForFaction } = require('../services/factionDiplomacy');
const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const { listObjectivesForFaction, publicObjectiveView } = require('../services/factionCollectiveObjectives');
const { getParticipationLedger } = require('../progression/product/participation-ledger');

const router = express.Router();

const COLLECTIVE_MILESTONES = [25, 50, 75, 100];

function collectiveAchievementMilestones(objectives) {
  const achievements = [];
  for (const objective of objectives) {
    for (const milestonePercent of COLLECTIVE_MILESTONES) {
      if (objective.progressPercent >= milestonePercent) {
        achievements.push({
          objectiveId: objective.objectiveId,
          title: objective.title,
          milestonePercent,
          label: milestonePercent === 100 ? 'Collective objective complete' : `${milestonePercent}% collective signal reached`,
        });
      }
    }
  }
  return achievements.slice(0, 16);
}

function membershipBenefitsForFaction(faction, identity) {
  return {
    progression: `Personal participation can credit ${identity.name} when policy accepts it—distinct from your personal level and Studio unlocks.`,
    social: `Faction profile module, shared culture (“${identity.tagline}”), diplomacy, and collective objectives.`,
    responsibilities: identity.motto ? `Cultural anchor: ${identity.motto}` : 'Represent the community; staging has no combat obligations.',
    safeguards: 'One active faction at a time. Zodiac-assigned membership cannot leave via self-service.',
    history: identity.description || null,
  };
}

async function enrichObjectiveContributorLabels(objectives, viewerId) {
  const viewerKey = viewerId ? String(viewerId) : null;
  const ids = new Set();
  for (const objective of objectives) {
    for (const row of objective.topContributors || []) ids.add(row.userId);
  }
  const users = ids.size
    ? await User.find({ _id: { $in: [...ids] } })
      .select('username displayName avatar isAiActor')
      .lean()
    : [];
  const byId = Object.fromEntries(users.map(u => [String(u._id), publicUserProjection(u)]));
  return objectives.map((objective) => {
    const topContributors = (objective.topContributors || []).map((row, index) => {
      const profile = byId[row.userId];
      const isViewer = Boolean(viewerKey && row.userId === viewerKey);
      return {
        ...row,
        username: profile?.username || null,
        displayName: profile?.displayName || null,
        isAiActor: profile?.isAiActor === true,
        isViewer,
        rank: index + 1,
      };
    });
    const viewerRow = viewerKey ? topContributors.find((row) => row.isViewer) : null;
    return {
      ...objective,
      topContributors,
      viewerRecognition: viewerRow
        ? { rank: viewerRow.rank, points: viewerRow.points, source: viewerRow.source || null }
        : null,
    };
  });
}

function mapFactionWorldEventRow(event) {
  const kind = event.payload?.contributionKind || event.payload?.activityKind || null;
  let label = 'Civilization signal';
  if (event.eventType === 'faction.agent_contribution') {
    label = kind ? `Faction contribution · ${kind.replace(/_/g, ' ')}` : 'Faction contribution';
  } else if (event.eventType === 'outrider.objective.updated') {
    label = 'Collective objective shift';
  } else if (event.eventType === 'cyberdope.activity.mirrored') {
    label = 'CyberDope activity mirrored';
  }
  return {
    eventId: event.eventId,
    eventType: event.eventType,
    occurredAt: event.occurredAt,
    label,
    narrative: event.payload?.narrative || event.payload?.objective || null,
    canonicalRef: event.payload?.canonicalRef || null,
    contributionKind: kind,
    actorAgentId: event.payload?.actorAgentId || event.actorAgentIds?.[0] || null,
    simulated: event.payload?.simulated !== false,
  };
}

async function factionCivilizationHistory(factionKey, limit = 14) {
  const events = await OutriderWorldEvent.find({
    'payload.factionKey': factionKey,
    eventType: { $in: ['faction.agent_contribution', 'cyberdope.activity.mirrored', 'outrider.objective.updated'] },
  })
    .sort({ occurredAt: -1, eventId: -1 })
    .limit(limit)
    .lean();
  return events.map(mapFactionWorldEventRow);
}

async function foundingLeaderMemory(factionKey, limit = 8) {
  const agentId = leaderAgentId(factionKey);
  if (!agentId) return [];
  const events = await OutriderWorldEvent.find({
    $or: [
      { 'payload.factionKey': factionKey },
      { 'payload.actorAgentId': agentId },
      { actorAgentIds: agentId },
    ],
    eventType: { $in: ['faction.agent_contribution', 'cyberdope.activity.mirrored', 'outrider.objective.updated'] },
  }).sort({ occurredAt: -1, eventId: -1 }).limit(limit).lean();
  return events.map(mapFactionWorldEventRow);
}

async function recentAiFactionActivity(factionKey, limit = 10) {
  const events = await OutriderWorldEvent.find({
    eventType: { $in: ['faction.agent_contribution', 'cyberdope.activity.mirrored'] },
    'payload.factionKey': factionKey,
  }).sort({ occurredAt: -1, eventId: -1 }).limit(limit).lean();
  return events.map(event => ({
    eventId: event.eventId,
    eventType: event.eventType,
    occurredAt: event.occurredAt,
    contributionKind: event.payload?.contributionKind || event.payload?.activityKind || null,
    canonicalRef: event.payload?.canonicalRef || null,
    actorAgentId: event.payload?.actorAgentId || event.actorAgentIds?.[0] || null,
    simulated: event.payload?.simulated !== false,
    label: event.eventType === 'faction.agent_contribution' ? 'AI faction contribution' : 'Outrider ↔ CyberDope mirror',
  }));
}
const safeMemberFields = 'isActive showOnlineStatus username displayName avatar isVerified isCreator faction profilePrivacy isPrivate followersCount';

async function factionSummary(faction, viewer) {
  const [memberCount, projection, membership] = await Promise.all([
    FactionMembership.countDocuments({ faction: faction._id, status: 'active' }),
    ProgressionProjection.findOne({ scope: 'faction', subjectId: faction.key }).select('+checkpoint').sort({ rebuiltAt: -1 }).lean(),
    viewer ? FactionMembership.findOne({ user: viewer._id, status: 'active' }).populate('faction', 'key name').lean() : null
  ]);
  const identity = findIdentity(faction);
  return {
    key: faction.key, name: faction.name, color: faction.color && faction.color !== '#39FF14' ? faction.color : identity.color,
    tagline: identity.tagline, description: identity.description, motto: identity.motto,
    founding: faction.founding, memberCount,
    progression: projection?.checkpoint ? { state: 'available', total: Math.floor((Number(projection.checkpoint.total) || 0) * 100) / 100, updatedAt: projection.rebuiltAt } : { state: 'unavailable' },
    relationship: !viewer ? 'visitor' : membership?.faction?.key === faction.key ? 'member' : membership ? 'other_faction' : 'unaffiliated',
    factionAssignmentLocked: membership ? membership.source === 'zodiac_signup' : false,
    canLeaveFaction: Boolean(
      membership?.faction?.key === faction.key
        && membership.source !== 'zodiac_signup',
    ),
    viewerContribution:
      viewer && membership?.faction?.key === faction.key && projection?.checkpoint?.contributors
        ? Math.round((Number(projection.checkpoint.contributors[String(viewer._id)]) || 0) * 100) / 100
        : null,
  };
}

async function publicAiProfile(user) {
  if (!user || user.isActive === false) return null;
  return publicUserProjection(user);
}

async function foundingLeaderForFaction(faction) {
  const agentId = leaderAgentId(faction.key);
  const user = await User.findOne({ outriderAgentId: agentId, isAiActor: true }).lean();
  if (!user) return null;
  const profile = await publicAiProfile(user);
  if (!profile) return null;
  return {
    ...profile,
    outriderAgentId: agentId,
    leaderTitle: founderTitle(faction.key) || null,
    currentObjective: leaderCurrentObjective(faction.key),
    simulationDisclosure: 'Autonomous AI inhabitant. Posts may be deterministic simulation on staging until live inference is authorized.',
  };
}

router.get('/civilization/ai-inhabitants', optionalAuth, async (_req, res, next) => {
  try {
    const users = await User.find({ isAiActor: true, outriderAgentId: { $ne: '' } })
      .sort({ faction: 1, username: 1 })
      .lean();
    const data = [];
    for (const user of users) {
      if (user.isActive === false) continue;
      data.push({
        ...publicUserProjection(user),
        simulationDisclosure: user.aiEntityRole === 'founding_leader'
          ? 'Founding faction leader · Outrider-linked identity'
          : 'Outrider-linked autonomous entity',
      });
    }
    res.json({ success: true, data, disclaimer: 'AI entities are labeled in-product. Staging may use deterministic simulation.' });
  } catch (error) { next(error); }
});

router.get('/civilization/standings', optionalAuth, async (_req, res, next) => {
  try {
    res.json({ success: true, data: await buildFactionCivilizationStandings() });
  } catch (error) { next(error); }
});

router.get('/civilization/diplomacy', optionalAuth, async (_req, res, next) => {
  try {
    res.json({
      success: true,
      data: { relations: await listPublicDiplomacy(), disclaimer: 'Non-combat diplomatic state. Alliances and rivalries do not enable combat on staging.' },
    });
  } catch (error) { next(error); }
});

router.get('/civilization/relationships', optionalAuth, async (_req, res, next) => {
  try {
    const OutriderAgentRelationship = require('../models/OutriderAgentRelationship');
    const { canonicalRelationshipKind } = require('../services/outriderRelationshipKind');
    const rows = await OutriderAgentRelationship.find({})
      .sort({ updatedAt: -1 })
      .limit(24)
      .lean();
    res.json({
      success: true,
      data: rows.map(r => ({
        sourceAgentId: r.sourceAgentId,
        targetAgentId: r.targetAgentId,
        kind: r.kind,
        kindCanonical: canonicalRelationshipKind(r.kind),
        strength: r.strength,
        publicState: r.publicState || {},
        updatedAt: r.updatedAt,
      })),
      disclaimer: 'Agent–agent bonds from Outrider. Private memory refs are not exposed.',
      simulated: process.env.NODE_ENV === 'staging',
    });
  } catch (error) { next(error); }
});

router.get('/civilization/feed', optionalAuth, async (_req, res, next) => {
  try {
    const events = await OutriderWorldEvent.find({
      eventType: { $in: ['cyberdope.activity.mirrored', 'faction.agent_contribution'] },
    }).sort({ occurredAt: -1, eventId: -1 }).limit(15).lean();
    res.json({
      success: true,
      data: events.map(event => ({
        eventId: event.eventId,
        eventType: event.eventType,
        occurredAt: event.occurredAt,
        factionKey: event.payload?.factionKey || null,
        canonicalRef: event.payload?.canonicalRef || null,
        actorAgentId: event.payload?.actorAgentId || event.actorAgentIds?.[0] || null,
        contributionKind: event.payload?.contributionKind || event.payload?.activityKind || null,
        label: event.eventType === 'faction.agent_contribution' ? 'AI faction contribution' : 'Outrider ↔ CyberDope mirror',
        simulated: event.payload?.simulated !== false,
      })),
      disclaimer: 'Civilization activity links to CyberDope when canonical references exist. Staging may label simulated AI contributions.',
    });
  } catch (error) { next(error); }
});

router.get('/civilization/season', optionalAuth, async (_req, res, next) => {
  try {
    const season = await resolveWarSeason();
    const [standings, presentation] = await Promise.all([
      buildFactionCivilizationStandings(),
      buildSeasonPresentation(season),
    ]);
    res.json({ success: true, data: { season, standings, ...presentation } });
  } catch (error) { next(error); }
});

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const factions = await Faction.find({ status: 'active' }).sort({ founding: -1, name: 1 }).lean();
    res.json({ success: true, data: await Promise.all(factions.map(faction => factionSummary(faction, req.user))) });
  } catch (error) { next(error); }
});

router.post('/:key/join', protect, async (req, res, next) => {
  try {
    const result = await joinFaction(req.user._id, req.params.key);
    res.json({ success: true, data: result });
  } catch (error) {
    const status = error.status || 500;
    if (status >= 500) return next(error);
    res.status(status).json({ success: false, message: error.message });
  }
});

router.post('/:key/leave', protect, async (req, res, next) => {
  try {
    const faction = await Faction.findOne({ key: req.params.key, status: 'active' });
    if (!faction) return res.status(404).json({ success: false, message: 'Faction not found' });
    const membership = await FactionMembership.findOne({ user: req.user._id, status: 'active', faction: faction._id });
    if (!membership) return res.status(400).json({ success: false, message: 'Not a member of this faction' });
    const result = await leaveFaction(req.user._id);
    res.json({ success: true, data: result });
  } catch (error) {
    const status = error.status || 500;
    if (status >= 500) return next(error);
    res.status(status).json({ success: false, message: error.message });
  }
});

router.get('/:key', optionalAuth, async (req, res, next) => {
  try {
    const faction = await Faction.findOne({ key: req.params.key, status: 'active' }).lean();
    if (!faction) return res.status(404).json({ success: false, message: 'Faction not found' });
    const summary = await factionSummary(faction, req.user);
    const [memberships, candidates, announcements] = await Promise.all([
      FactionMembership.find({ faction: faction._id, status: 'active' }).sort({ joinedAt: -1 }).limit(24).populate('user', safeMemberFields).lean(),
      Post.find({ faction: faction.name, status: 'published' }).sort({ createdAt: -1, _id: -1 }).limit(24).populate('author', safeMemberFields),
      Announcement.find({ isActive: true, $or: [{ targetType: 'all' }, ...(req.user?.faction === faction.name ? [{ targetType: 'faction', targetFaction: faction.name }] : [])] }).sort({ createdAt: -1 }).limit(8).select('title message mediaUrl createdAt targetType').lean()
    ]);
    const activity = [];
    for (const post of candidates) if (post.author && post.author.isActive !== false && (await canViewPost(req.user, post, post.author)).allowed) {
      const value = post.toObject();
      const publicFields = ['_id', 'type', 'title', 'content', 'description', 'mediaUrl', 'thumbnailUrl', 'createdAt'];
      activity.push({ ...Object.fromEntries(publicFields.filter(key => value[key] !== undefined).map(key => [key, value[key]])), author: publicUserProjection(value.author) });
    }
    const members = [];
    for (const item of memberships) if (item.user && item.user.isActive !== false && (await canViewProfile(req.user, item.user)).allowed) members.push(publicUserProjection(item.user));
    const foundingLeader = await foundingLeaderForFaction(faction);
    const factionIdentity = findIdentity(faction);
    const [aiActivity, diplomacy, foundingLeaderMemoryRows, civilizationHistory, viewerLedger] = await Promise.all([
      recentAiFactionActivity(faction.key),
      diplomacyForFaction(faction.key),
      foundingLeaderMemory(faction.key),
      factionCivilizationHistory(faction.key),
      summary.relationship === 'member' && req.user ? getParticipationLedger(req.user._id) : null,
    ]);
    const collectiveObjectives = await enrichObjectiveContributorLabels(
      (await listObjectivesForFaction(faction.key)).map(publicObjectiveView),
      summary.relationship === 'member' ? req.user?._id : null,
    );
    res.json({
      success: true,
      data: {
        ...summary,
        foundingLeader,
        members,
        activity: activity.slice(0, 12),
        aiActivity,
        diplomacy,
        announcements,
        foundingLeaderMemory: foundingLeaderMemoryRows,
        civilizationHistory,
        membershipBenefits: membershipBenefitsForFaction(faction, factionIdentity),
        collectiveAchievements: collectiveAchievementMilestones(collectiveObjectives),
        viewerParticipationHistory: viewerLedger?.recentActivity?.slice(0, 10) || null,
        collectiveObjectives,
      },
    });
  } catch (error) { next(error); }
});

module.exports = router;
