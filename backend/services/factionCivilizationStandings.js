'use strict';

const Faction = require('../models/Faction');
const ProgressionProjection = require('../models/ProgressionProjection');
const { findIdentity } = require('./factionCatalog');

/** Canonical civilization standings — progression faction checkpoints only (not admin engagement stats). */
async function buildFactionCivilizationStandings() {
  const [factions, projections] = await Promise.all([
    Faction.find({ status: 'active' }).select('key name color').lean(),
    ProgressionProjection.find({ scope: 'faction' }).select('+checkpoint subjectId rebuiltAt').lean(),
  ]);
  const byKey = new Map(projections.map(p => [String(p.subjectId), p]));
  const standings = factions.map(faction => {
    const projection = byKey.get(faction.key);
    const identity = findIdentity(faction);
    const total = projection?.checkpoint ? Math.floor((Number(projection.checkpoint.total) || 0) * 100) / 100 : 0;
    return {
      key: faction.key,
      name: faction.name,
      color: faction.color && faction.color !== '#39FF14' ? faction.color : identity.color,
      progressionTotal: total,
      projectionState: projection ? 'available' : 'unavailable',
      updatedAt: projection?.rebuiltAt || null,
    };
  });
  standings.sort((a, b) => b.progressionTotal - a.progressionTotal || a.name.localeCompare(b.name));
  standings.forEach((row, index) => { row.rank = index + 1; });
  return {
    seasonPhase: 'preview',
    warMechanicsEnabled: false,
    dataSource: 'progression_projection',
    disclaimer: 'Standings use canonical faction progression checkpoints only. Weekly battles, takeovers, and territory are not active in this preview phase.',
    standings,
    generatedAt: new Date().toISOString(),
  };
}

module.exports = { buildFactionCivilizationStandings };