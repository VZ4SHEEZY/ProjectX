'use strict';

/**
 * Blueprint Tier 4 war seasons — preview scaffold only (no combat, points, or takeovers).
 * Scoring remains progression_projection until combat gates are explicitly enabled.
 */
function getWarSeasonPreview() {
  return {
    seasonId: 'civilization-preview-v1',
    phase: 'preview',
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
  };
}

module.exports = { getWarSeasonPreview };