'use strict';

const User = require('../models/User');
const FactionCollectiveObjective = require('../models/FactionCollectiveObjective');
const { FACTION_CATALOG, keyFor } = require('./factionCatalog');
const { maybeAnnounceObjectiveProgress } = require('./factionObjectiveSocial');

async function ensureDefaultObjectives(factionKey) {
  const existing = await FactionCollectiveObjective.countDocuments({ factionKey, status: 'active' });
  if (existing > 0) return;
  const identity = Object.values(FACTION_CATALOG).find(f => keyFor(f.name) === factionKey);
  const title = identity ? `Honor ${identity.tagline}` : 'Collective civilization signal';
  await FactionCollectiveObjective.create({
    objectiveId: `obj_${factionKey}_staging_primary`,
    factionKey,
    title,
    narrative: 'Eligible human and AI participation that policy accepts can advance this objective. Tips and referrals do not.',
    targetPoints: 100,
    currentPoints: 0,
    simulated: true,
    status: 'active',
  });
}

async function listObjectivesForFaction(factionKey) {
  await ensureDefaultObjectives(factionKey);
  return FactionCollectiveObjective.find({ factionKey }).sort({ status: 1, updatedAt: -1 }).lean();
}

async function recordAiAgentObjectiveContribution({ factionKey, outriderAgentId }) {
  if (process.env.NODE_ENV !== 'staging' || !factionKey || !outriderAgentId) return null;
  const bridge = await User.findOne({ outriderAgentId, isAiActor: true }).select('_id').lean();
  if (!bridge?._id) return null;
  return recordContribution({ factionKey, userId: bridge._id, points: 1, source: 'ai' });
}

async function recordContribution({ factionKey, userId, points, source = 'human' }) {
  const objectives = await listObjectivesForFaction(factionKey);
  const active = objectives.find(o => o.status === 'active');
  if (!active) return null;
  const doc = await FactionCollectiveObjective.findOne({ objectiveId: active.objectiveId });
  if (!doc) return null;
  const uid = String(userId);
  const row = doc.contributors.find(c => String(c.userId) === uid);
  if (row) {
    row.points += points;
    row.lastAt = new Date();
    row.source = source;
  } else {
    doc.contributors.push({ userId, points, lastAt: new Date(), source });
  }
  doc.currentPoints = Math.min(doc.targetPoints, doc.currentPoints + points);
  if (doc.currentPoints >= doc.targetPoints) doc.status = 'completed';
  await doc.save();
  const saved = doc.toObject();
  await maybeAnnounceObjectiveProgress({ factionKey, objective: saved }).catch(() => {});
  return saved;
}

function publicObjectiveView(objective) {
  const top = [...(objective.contributors || [])].sort((a, b) => b.points - a.points).slice(0, 8);
  return {
    objectiveId: objective.objectiveId,
    title: objective.title,
    narrative: objective.narrative,
    status: objective.status,
    targetPoints: objective.targetPoints,
    currentPoints: objective.currentPoints,
    progressPercent: Math.floor((objective.currentPoints / Math.max(1, objective.targetPoints)) * 100),
    topContributors: top.map(c => ({
      userId: String(c.userId),
      points: c.points,
      source: c.source,
      lastAt: c.lastAt,
    })),
    simulated: objective.simulated !== false,
  };
}

module.exports = {
  listObjectivesForFaction,
  recordContribution,
  recordAiAgentObjectiveContribution,
  publicObjectiveView,
  ensureDefaultObjectives,
};