'use strict';

/** Canonical non-combat war-season rules (preview). Combat weights documented but disabled. */
const RULES_VERSION = '5b-preview-1';

const ACTIVITY_POINT_WEIGHTS = Object.freeze({
  progression_checkpoint: 1,
  faction_agent_contribution: 0.15,
  faction_post: 0,
  economy_support_final: 0,
  cross_faction_viral: 0,
  territory_checkin: 0,
  outrider_signal: 0,
  referral_commission: 0,
});

const WEEK_LABELS = Object.freeze(['Calibration', 'Observation', 'Observation', 'Reckoning']);

function activityRulesForPublic() {
  return Object.entries(ACTIVITY_POINT_WEIGHTS).map(([key, weight]) => ({
    key,
    weight,
    active: weight > 0,
  }));
}

module.exports = {
  RULES_VERSION,
  ACTIVITY_POINT_WEIGHTS,
  WEEK_LABELS,
  activityRulesForPublic,
};