'use strict';

/** Canonical Drip style IDs — must match `utils/drip/styleCatalog.js` family ids. */
const DRIP_STYLE_CATALOG = Object.freeze([
  { id: 'memory_shards', name: 'Memory Shards', tier: 'core', description: 'Fractured recall glass — default invitation.' },
  { id: 'vertical_bleed', name: 'Vertical Bleed', tier: 'core', description: 'Signal drips leaking from the memory lane.' },
  { id: 'signal_rings', name: 'Signal Rings', tier: 'core', description: 'Concentric transmission halos.' },
  { id: 'circuit_lattice', name: 'Circuit Lattice', progressionUnlockId: 'profile_accent', description: 'Earned at Established tier — grid cognition.' },
  { id: 'arc_burst', name: 'Arc Burst', progressionUnlockId: 'dimension_spotlight', description: 'Earned spotlight tier — radial burst.' },
  { id: 'void_blobs', name: 'Void Blobs', progressionUnlockId: 'signal_aura', description: 'Earned aura tier — organic void shapes.' },
  { id: 'hex_weave', name: 'Hex Weave', progressionUnlockId: 'legend_mark', description: 'Legend-tier woven hex membrane.' },
  { id: 'drip_cascade', name: 'Drip Cascade', progressionUnlockId: 'apex_signature', description: 'Apex-tier cascading memory rivers.' },
]);

const STYLE_IDS = new Set(DRIP_STYLE_CATALOG.map(s => s.id));

function catalogEntry(styleId) {
  return DRIP_STYLE_CATALOG.find(s => s.id === styleId) || null;
}

function coreStyleIds() {
  return DRIP_STYLE_CATALOG.filter(s => s.tier === 'core').map(s => s.id);
}

function presentationCatalog() {
  return DRIP_STYLE_CATALOG.map(({ id, name, tier, progressionUnlockId, description }) => ({
    id,
    name,
    tier: tier || 'progression',
    progressionUnlockId: progressionUnlockId || null,
    description,
    purchasable: false,
  }));
}

module.exports = {
  DRIP_STYLE_CATALOG,
  STYLE_IDS,
  catalogEntry,
  coreStyleIds,
  presentationCatalog,
};