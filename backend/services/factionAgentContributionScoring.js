'use strict';

const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const Faction = require('../models/Faction');
const { ACTIVITY_POINT_WEIGHTS } = require('./factionWarSeasonRules');

function contributionEventId(canonicalRef) {
  const crypto = require('crypto');
  const digest = crypto.createHash('sha256').update(`faction.agent_contribution:${String(canonicalRef)}`).digest('hex').slice(0, 40);
  return `evt_fac_contrib_${digest}`;
}

function pointsFromContributionCount(count) {
  const weight = ACTIVITY_POINT_WEIGHTS.faction_agent_contribution || 0;
  const safe = Math.max(0, Number(count) || 0);
  return Math.floor(safe * weight * 100) / 100;
}

/**
 * Count deduplicated AI faction contributions in a window (canonicalRef uniqueness).
 */
async function aggregateFactionAgentContributions({ startsAt, endsAt } = {}) {
  const filter = { eventType: 'faction.agent_contribution' };
  if (startsAt || endsAt) {
    filter.occurredAt = {};
    if (startsAt) filter.occurredAt.$gte = new Date(startsAt);
    if (endsAt) filter.occurredAt.$lte = new Date(endsAt);
  }
  const events = await OutriderWorldEvent.find(filter).select('eventId payload occurredAt').lean();
  const factionIds = new Set();
  const perFactionRefs = new Map();
  for (const evt of events) {
    const ref = evt.payload?.canonicalRef ? String(evt.payload.canonicalRef) : evt.eventId;
    const factionId = evt.payload?.factionKey || evt.payload?.factionId;
    if (!factionId) continue;
    factionIds.add(String(factionId));
    const bucket = perFactionRefs.get(String(factionId)) || new Set();
    if (bucket.has(ref)) continue;
    bucket.add(ref);
    perFactionRefs.set(String(factionId), bucket);
  }
  const factionDocs = await Faction.find({
    $or: [
      { _id: { $in: [...factionIds].filter(id => /^[a-f0-9]{24}$/i.test(id)) } },
      { key: { $in: [...factionIds] } },
    ],
  }).select('key _id').lean();
  const keyByIdentity = new Map();
  for (const doc of factionDocs) {
    keyByIdentity.set(String(doc._id), doc.key);
    keyByIdentity.set(doc.key, doc.key);
  }
  const totalsByFactionKey = {};
  for (const [identity, refs] of perFactionRefs.entries()) {
    const factionKey = keyByIdentity.get(identity) || identity;
    totalsByFactionKey[factionKey] = (totalsByFactionKey[factionKey] || 0) + refs.size;
  }
  return totalsByFactionKey;
}

module.exports = {
  contributionEventId,
  pointsFromContributionCount,
  aggregateFactionAgentContributions,
};