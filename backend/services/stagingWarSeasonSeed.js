'use strict';

const FactionWarSeason = require('../models/FactionWarSeason');

const PREVIEW_SEASON = Object.freeze({
  seasonId: 'civilization-preview-v1',
  phase: 'preview',
  status: 'active',
  combatEnabled: false,
  scoringSource: 'progression_projection',
  label: 'Observation season',
  rules: [
    'Faction standings use canonical progression faction checkpoints only.',
    'Weekly battles, takeovers, fractures, and territory are not active.',
    'Admin engagement counts are not war input.',
  ],
  blueprintRefs: ['CYBERDOPE_BLUEPRINT_SUMMARY.md Tier 4', 'docs/PHASE-5-V2-EPICS.md §5b'],
  startsAt: null,
  endsAt: null,
  nextGate: 'Signed policy + season document before enabling point capture',
  dataSource: 'staging_demonstration',
});

async function seedStagingWarSeasonPreview() {
  await FactionWarSeason.updateMany({ status: 'active', seasonId: { $ne: PREVIEW_SEASON.seasonId } }, { $set: { status: 'archived', phase: 'archived' } });
  const doc = await FactionWarSeason.findOneAndUpdate(
    { seasonId: PREVIEW_SEASON.seasonId },
    { $set: PREVIEW_SEASON },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  return { ok: true, seasonId: doc.seasonId, combatEnabled: doc.combatEnabled };
}

async function removeStagingWarSeasonPreview() {
  const result = await FactionWarSeason.deleteOne({ seasonId: PREVIEW_SEASON.seasonId, dataSource: 'staging_demonstration' });
  return { ok: true, deleted: result.deletedCount };
}

module.exports = { PREVIEW_SEASON, seedStagingWarSeasonPreview, removeStagingWarSeasonPreview };