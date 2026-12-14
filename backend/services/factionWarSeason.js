'use strict';

const FactionWarSeason = require('../models/FactionWarSeason');
const { PREVIEW_SEASON } = require('./stagingWarSeasonSeed');

function toPublicSeason(doc) {
  if (!doc) return { ...PREVIEW_SEASON };
  return {
    seasonId: doc.seasonId,
    phase: doc.phase,
    combatEnabled: doc.combatEnabled,
    scoringSource: doc.scoringSource,
    label: doc.label,
    rules: doc.rules || [],
    weekLabels: doc.weekLabels || [],
    weekLengthDays: doc.weekLengthDays || 7,
    rulesVersion: doc.rulesVersion || '',
    blueprintRefs: doc.blueprintRefs || [],
    startsAt: doc.startsAt || null,
    endsAt: doc.endsAt || null,
    nextGate: doc.nextGate || '',
    dataSource: doc.dataSource || null,
    updatedAt: doc.updatedAt,
  };
}

/** Blueprint Tier 4 — load persisted season or static preview default. */
async function resolveWarSeason() {
  const active = await FactionWarSeason.findOne({ status: 'active' }).sort({ updatedAt: -1 }).lean();
  return toPublicSeason(active);
}

function getWarSeasonPreview() {
  return { ...PREVIEW_SEASON };
}

module.exports = { resolveWarSeason, getWarSeasonPreview, toPublicSeason };