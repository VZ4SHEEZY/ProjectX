'use strict';

const FactionDiplomacyRelation = require('../models/FactionDiplomacyRelation');

/** Non-combat, persistent faction diplomacy (canonical narrative edges). */
const CANONICAL_EDGES = Object.freeze([
  { sourceFactionKey: 'neon_wraith', targetFactionKey: 'chrome_legion', kind: 'rivalry', strength: -0.6, narrative: 'Ghosts versus order — infiltration meets discipline.' },
  { sourceFactionKey: 'iron_veil', targetFactionKey: 'steel_covenant', kind: 'alliance', strength: 0.7, narrative: 'Shared doctrine of endurance on the front lines.' },
  { sourceFactionKey: 'inferno_grid', targetFactionKey: 'ember_protocol', kind: 'alliance', strength: 0.5, narrative: 'Burn-and-rebuild philosophy aligns despite different tactics.' },
  { sourceFactionKey: 'gold_syndicate', targetFactionKey: 'copper_throne', kind: 'trade_pact', strength: 0.4, narrative: 'Liquidity meets legacy capital — wary mutual respect.' },
  { sourceFactionKey: 'void_circuit', targetFactionKey: 'binary_ghost', kind: 'alliance', strength: 0.6, narrative: 'Shared obsession with executable truth.' },
  { sourceFactionKey: 'scarlet_dominion', targetFactionKey: 'obsidian_pact', kind: 'cold_war', strength: -0.3, narrative: 'Public narratives clash while backchannels stay opaque.' },
  { sourceFactionKey: 'azure_phantom', targetFactionKey: 'chrome_legion', kind: 'rivalry', strength: -0.4, narrative: 'Borderless runners versus rigid hierarchy.' },
  { sourceFactionKey: 'toxic_bloom', targetFactionKey: 'inferno_grid', kind: 'rivalry', strength: -0.5, narrative: 'Reclamation versus scorched-earth acceleration.' },
]);

function relationId(sourceFactionKey, targetFactionKey) {
  const pair = [sourceFactionKey, targetFactionKey].sort();
  return `dip_${pair[0]}__${pair[1]}`;
}

async function seedCanonicalFactionDiplomacy() {
  const ops = CANONICAL_EDGES.map(edge => FactionDiplomacyRelation.findOneAndUpdate(
    { relationId: relationId(edge.sourceFactionKey, edge.targetFactionKey) },
    {
      $set: {
        ...edge,
        relationId: relationId(edge.sourceFactionKey, edge.targetFactionKey),
        visibility: 'public',
        origin: 'canonical_seed',
        combatImplications: false,
      },
    },
    { upsert: true, new: true },
  ));
  await Promise.all(ops);
  return { seeded: CANONICAL_EDGES.length };
}

async function listPublicDiplomacy() {
  const rows = await FactionDiplomacyRelation.find({ visibility: 'public' })
    .sort({ kind: 1, sourceFactionKey: 1 })
    .lean();
  return rows.map(row => ({
    relationId: row.relationId,
    sourceFactionKey: row.sourceFactionKey,
    targetFactionKey: row.targetFactionKey,
    kind: row.kind,
    strength: row.strength,
    narrative: row.narrative,
    combatImplications: row.combatImplications === true,
  }));
}

async function diplomacyForFaction(factionKey) {
  const rows = await FactionDiplomacyRelation.find({
    visibility: 'public',
    $or: [{ sourceFactionKey: factionKey }, { targetFactionKey: factionKey }],
  }).lean();
  return rows.map(row => {
    const counterparty = row.sourceFactionKey === factionKey ? row.targetFactionKey : row.sourceFactionKey;
    return {
      relationId: row.relationId,
      counterpartyFactionKey: counterparty,
      kind: row.kind,
      strength: row.sourceFactionKey === factionKey ? row.strength : -row.strength,
      narrative: row.narrative,
      combatImplications: row.combatImplications === true,
    };
  });
}

module.exports = {
  seedCanonicalFactionDiplomacy,
  listPublicDiplomacy,
  diplomacyForFaction,
  relationId,
};