'use strict';

const FactionWarSeason = require('../models/FactionWarSeason');
const FactionWarWeekStanding = require('../models/FactionWarWeekStanding');
const { RULES_VERSION, WEEK_LABELS } = require('./factionWarSeasonRules');
const { syncStagingWeekStandingsFromProjections } = require('./factionWarSeasonScoring');

const MS_DAY = 86_400_000;

function previewSeasonBounds() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - 8);
  const end = new Date(start.getTime() + 28 * MS_DAY);
  return { startsAt: start, endsAt: end };
}

function buildPreviewSeasonDocument() {
  const { startsAt, endsAt } = previewSeasonBounds();
  return {
    seasonId: 'civilization-preview-v1',
    phase: 'preview',
    status: 'active',
    combatEnabled: false,
    scoringSource: 'progression_projection',
    label: 'Observation season',
    rulesVersion: RULES_VERSION,
    weekLengthDays: 7,
    weekLabels: [...WEEK_LABELS],
    rules: [
      'Faction standings use canonical progression faction checkpoints only.',
      'Weekly activity points follow docs/PHASE-5B-WAR-SEASON-RULES.md (non-combat).',
      'Weekly battles, takeovers, fractures, and territory are not active.',
      'Admin engagement counts are not war input.',
    ],
    blueprintRefs: ['CYBERDOPE_BLUEPRINT_SUMMARY.md Tier 4', 'docs/PHASE-5B-WAR-SEASON-RULES.md'],
    startsAt,
    endsAt,
    nextGate: 'Signed policy + combatEnabled review before PvP battles',
    dataSource: 'staging_demonstration',
  };
}

const PREVIEW_SEASON = Object.freeze({
  ...buildPreviewSeasonDocument(),
  startsAt: null,
  endsAt: null,
});

async function seedStagingWarSeasonPreview() {
  const payload = buildPreviewSeasonDocument();
  await FactionWarSeason.updateMany({ status: 'active', seasonId: { $ne: payload.seasonId } }, { $set: { status: 'archived', phase: 'archived' } });
  const doc = await FactionWarSeason.findOneAndUpdate(
    { seasonId: payload.seasonId },
    { $set: payload },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  await syncStagingWeekStandingsFromProjections(doc);
  return { ok: true, seasonId: doc.seasonId, combatEnabled: doc.combatEnabled };
}

async function removeStagingWarSeasonPreview() {
  const seasonId = 'civilization-preview-v1';
  await FactionWarWeekStanding.deleteMany({ seasonId, dataSource: 'staging_demonstration' });
  const result = await FactionWarSeason.deleteOne({ seasonId, dataSource: 'staging_demonstration' });
  return { ok: true, deleted: result.deletedCount };
}

module.exports = { PREVIEW_SEASON, seedStagingWarSeasonPreview, removeStagingWarSeasonPreview };