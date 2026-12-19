'use strict';

/**
 * Drip style catalog — prototype uses automatic assignment only.
 * Future: creator selection, faction packs, progression unlock ids, premium skus.
 */
export const DRIP_EFFECT_FAMILIES = [
  { id: 'memory_shards', label: 'Memory shards', tier: 'core' },
  { id: 'vertical_bleed', label: 'Vertical bleed', tier: 'core' },
  { id: 'signal_rings', label: 'Signal rings', tier: 'core' },
  { id: 'circuit_lattice', label: 'Circuit lattice', tier: 'core' },
  { id: 'arc_burst', label: 'Arc burst', tier: 'core' },
  { id: 'void_blobs', label: 'Void blobs', tier: 'core' },
  { id: 'hex_weave', label: 'Hex weave', tier: 'expansion' },
  { id: 'drip_cascade', label: 'Drip cascade', tier: 'expansion' },
];

/** Entitlement channels (documented; not enforced in staging prototype). */
export const DRIP_ENTITLEMENT_SOURCES = {
  automatic: 'Per-content procedural default',
  creator_preset: 'Saved creator style preset',
  post_override: 'Single-post customization',
  faction_pack: 'Faction-wide style collection',
  progression_unlock: 'Earned via participation progression',
  achievement: 'Achievement or seasonal exclusive',
  premium_purchase: 'Purchased cosmetic — separate ledger from earned status',
  marketplace_designer: 'Third-party Drip Studio / marketplace (future)',
};