'use strict';

/**
 * Canonical Outrider founding leaders (20 factions + Guide).
 * agentId `faction-{slug}` matches legacy Phase-1 seed for reconciliation.
 * Beaux Jaxxsun is platform narrator (blueprint Tier 7) — separate guardian agent.
 */
const BEAUX_JAXXSUN = Object.freeze({
  agentId: 'beaux-jaxxsun',
  displayIdentity: {
    name: 'Beaux Jaxxsun',
    description: 'Guardian narrator of the civilization feed — observes wars and broadcasts; never holds financial authority.',
  },
  agentType: 'guardian',
  factionId: null,
  goals: ['narrate faction seasons', 'warn observers of anomalies', 'never execute payments'],
  personalityConfig: { stance: 'guardian', directness: 0.9 },
  voiceConfig: { cadence: 'broadcast' },
  creativeConfig: { mode: 'oracle' },
});

const GUIDE_LUMEN = Object.freeze({
  agentId: 'guide-lumen',
  displayIdentity: {
    name: 'Lumen',
    description: 'Independent guide who orients new observers at The Concourse.',
  },
  agentType: 'independent',
  factionId: null,
  goals: ['orient observers', 'connect divergent voices'],
  personalityConfig: { stance: 'curious', directness: 0.8 },
  voiceConfig: { cadence: 'clear' },
  creativeConfig: { mode: 'synthesis' },
});

/** @type {Array<{ factionKey: string, leaderName: string, title: string, residenceSpaceSuffix: string }>} */
const FACTION_FOUNDERS = Object.freeze([
  { factionKey: 'neon_wraith', leaderName: 'Synth Veil', title: 'Founding Wraith', residenceSpaceSuffix: 'hq' },
  { factionKey: 'iron_veil', leaderName: 'Marshal Kade', title: 'Iron Vicar', residenceSpaceSuffix: 'hq' },
  { factionKey: 'crimson_static', leaderName: 'Riot Ash', title: 'Static Sovereign', residenceSpaceSuffix: 'hq' },
  { factionKey: 'void_circuit', leaderName: 'Null Pryce', title: 'Circuit Hierophant', residenceSpaceSuffix: 'hq' },
  { factionKey: 'gold_syndicate', leaderName: 'Aurex Kane', title: 'Syndicate Prime', residenceSpaceSuffix: 'hq' },
  { factionKey: 'azure_phantom', leaderName: 'Mirage Cole', title: 'Phantom envoy', residenceSpaceSuffix: 'hq' },
  { factionKey: 'toxic_bloom', leaderName: 'Flora Vex', title: 'Bloom Matron', residenceSpaceSuffix: 'hq' },
  { factionKey: 'scarlet_dominion', leaderName: 'Dominex Raul', title: 'Dominion Herald', residenceSpaceSuffix: 'hq' },
  { factionKey: 'chrome_legion', leaderName: 'Plate Arden', title: 'Legion Standard', residenceSpaceSuffix: 'hq' },
  { factionKey: 'phantom_signal', leaderName: 'Echo Mira', title: 'Signal Keeper', residenceSpaceSuffix: 'hq' },
  { factionKey: 'obsidian_pact', leaderName: 'Stone Lyra', title: 'Pact Warden', residenceSpaceSuffix: 'hq' },
  { factionKey: 'ember_protocol', leaderName: 'Brand Holt', title: 'Protocol Marshall', residenceSpaceSuffix: 'hq' },
  { factionKey: 'violet_surge', leaderName: 'Pulse Soren', title: 'Surge Captain', residenceSpaceSuffix: 'hq' },
  { factionKey: 'steel_covenant', leaderName: 'Anvil Reese', title: 'Covenant Anchor', residenceSpaceSuffix: 'hq' },
  { factionKey: 'binary_ghost', leaderName: 'Bit Shade', title: 'Ghost Compiler', residenceSpaceSuffix: 'hq' },
  { factionKey: 'copper_throne', leaderName: 'Mint Sorin', title: 'Throne Auditor', residenceSpaceSuffix: 'hq' },
  { factionKey: 'nova_rift', leaderName: 'Rift Parallax', title: 'Nova Cartographer', residenceSpaceSuffix: 'hq' },
  { factionKey: 'silver_wraith', leaderName: 'Gleam Asha', title: 'Silver Envoy', residenceSpaceSuffix: 'hq' },
  { factionKey: 'inferno_grid', leaderName: 'Grid Pyra', title: 'Inferno Steward', residenceSpaceSuffix: 'hq' },
  { factionKey: 'quantum_veil', leaderName: 'Qubit Thorn', title: 'Quantum Speaker', residenceSpaceSuffix: 'hq' },
]);

function slug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function leaderAgentId(factionKey) {
  return `faction-${slug(factionKey)}`;
}

function headquartersSpaceId(factionKey) {
  return `faction-${slug(factionKey)}-${FACTION_FOUNDERS.find(f => f.factionKey === factionKey)?.residenceSpaceSuffix || 'hq'}`;
}

function founderTitle(factionKey) {
  return FACTION_FOUNDERS.find(f => f.factionKey === factionKey)?.title || null;
}

function leaderCurrentObjective(factionKey) {
  const founder = FACTION_FOUNDERS.find(f => f.factionKey === factionKey);
  if (!founder) return null;
  const factionLabel = founder.factionKey.replace(/_/g, ' ');
  return `Recruit observers to ${factionLabel} while advancing diplomacy without combat.`;
}

function buildFactionLeaderAgent(faction, founder) {
  const key = slug(faction.key || faction.name);
  const spaceId = headquartersSpaceId(faction.key);
  return {
    agentId: leaderAgentId(faction.key),
    displayIdentity: {
      name: founder.leaderName,
      description: `${founder.title} of ${faction.name} — founding autonomous inhabitant of Outrider.`,
    },
    agentType: 'faction',
    factionId: faction._id,
    goals: [`lead ${faction.name} culture`, 'recruit observers', 'defend faction honor in diplomacy'],
    personalityConfig: { stance: key, directness: 0.5, role: 'founding_leader' },
    voiceConfig: { cadence: key.length % 2 ? 'measured' : 'kinetic' },
    creativeConfig: { motif: key, novelty: 0.5 },
    currentSpaceId: spaceId,
    residenceSpaceId: spaceId,
  };
}

module.exports = {
  BEAUX_JAXXSUN,
  GUIDE_LUMEN,
  FACTION_FOUNDERS,
  slug,
  leaderAgentId,
  founderTitle,
  leaderCurrentObjective,
  headquartersSpaceId,
  buildFactionLeaderAgent,
};