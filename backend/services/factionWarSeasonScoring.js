'use strict';

const FactionWarWeekStanding = require('../models/FactionWarWeekStanding');
const { buildFactionCivilizationStandings } = require('./factionCivilizationStandings');
const { ACTIVITY_POINT_WEIGHTS, activityRulesForPublic, RULES_VERSION } = require('./factionWarSeasonRules');
const { buildCalendarWeeks, resolveCurrentWeek } = require('./factionWarSeasonCalendar');
const { aggregateFactionAgentContributions, pointsFromContributionCount } = require('./factionAgentContributionScoring');

function pointsFromCheckpoint(progressionTotal) {
  const base = Math.max(0, Number(progressionTotal) || 0);
  return Math.floor(base * (ACTIVITY_POINT_WEIGHTS.progression_checkpoint || 0) * 100) / 100;
}

/** Derive demo weekly rows from current civilization standings (idempotent upsert). */
async function syncStagingWeekStandingsFromProjections(season) {
  if (!season?.seasonId) return { ok: false, reason: 'missing_season' };
  const standings = await buildFactionCivilizationStandings();
  const currentWeek = resolveCurrentWeek(season);
  const weekIndex = currentWeek?.weekIndex || 1;
  const agentTotals = currentWeek
    ? await aggregateFactionAgentContributions({ startsAt: currentWeek.startsAt, endsAt: currentWeek.endsAt })
    : await aggregateFactionAgentContributions();
  const ops = standings.standings.map(row => {
    const checkpointPts = pointsFromCheckpoint(row.progressionTotal);
    const agentCount = agentTotals[row.key] || 0;
    const agentPts = pointsFromContributionCount(agentCount);
    const totalPoints = Math.floor((checkpointPts + agentPts) * 100) / 100;
    const activityBreakdown = {
      progression_checkpoint: checkpointPts,
      ...(agentPts > 0 ? { faction_agent_contribution: agentPts } : {}),
    };
    return FactionWarWeekStanding.findOneAndUpdate(
      { seasonId: season.seasonId, weekIndex, factionKey: row.key },
      {
        $set: {
          totalPoints,
          activityBreakdown,
          dataSource: season.dataSource || 'staging_demonstration',
        },
      },
      { upsert: true, new: true },
    );
  });
  await Promise.all(ops);
  return { ok: true, weekIndex, factions: standings.standings.length };
}

async function buildWeeklyLeaderboard(season, weekIndex) {
  const rows = await FactionWarWeekStanding.find({ seasonId: season.seasonId, weekIndex })
    .sort({ totalPoints: -1, factionKey: 1 })
    .lean();
  const leaderboard = rows.map((row, index) => ({
    rank: index + 1,
    factionKey: row.factionKey,
    totalPoints: row.totalPoints,
    activityBreakdown: row.activityBreakdown || {},
    dataSource: row.dataSource,
  }));
  return leaderboard;
}

async function buildSeasonPresentation(season) {
  const calendar = buildCalendarWeeks(season);
  const currentWeek = resolveCurrentWeek(season);
  const weekIndex = currentWeek?.weekIndex || 1;
  if (season?.dataSource === 'staging_demonstration') {
    await syncStagingWeekStandingsFromProjections(season);
  }
  const weeklyLeaderboard = await buildWeeklyLeaderboard(season, weekIndex);
  return {
    rulesVersion: RULES_VERSION,
    activityRules: activityRulesForPublic(),
    calendar,
    currentWeek,
    weekly: {
      weekIndex,
      leaderboard: weeklyLeaderboard,
      combatScoringEnabled: false,
    },
  };
}

module.exports = {
  buildSeasonPresentation,
  syncStagingWeekStandingsFromProjections,
  pointsFromCheckpoint,
};