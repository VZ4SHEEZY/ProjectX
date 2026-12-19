export type ProgressionCosmeticsPrefs = {
  activeBadgeId?: string | null;
  accentSource?: 'off' | 'progression' | 'apex';
  spotlightDimension?: string | null;
  auraEnabled?: boolean;
};

export const PROGRESSION_DIMENSION_OPTIONS = [
  ['creation', 'Creation'],
  ['social', 'Social'],
  ['influence', 'Influence'],
  ['community', 'Community'],
  ['exploration', 'Exploration'],
  ['creator', 'Creator'],
  ['economy', 'Support'],
  ['builder_ai', 'Builder + AI'],
] as const;

export const PROGRESSION_UNLOCK_CATALOG = [
  { id: 'signal_mark', level: 1, type: 'badge', name: 'Signal Mark' },
  { id: 'profile_accent', level: 11, type: 'profile_cosmetic', name: 'Profile Accent' },
  { id: 'dimension_spotlight', level: 26, type: 'profile_module', name: 'Dimension Spotlight' },
  { id: 'signal_aura', level: 51, type: 'visual_effect', name: 'Signal Aura' },
  { id: 'legend_mark', level: 76, type: 'badge', name: 'Legend Mark' },
  { id: 'apex_signature', level: 100, type: 'profile_cosmetic', name: 'Apex Signature' },
] as const;

/** Maps progression unlock ids → Drip catalog family ids (presentation only). */
export const DRIP_STYLE_PROGRESSION_MAP: Record<string, string> = {
  profile_accent: 'circuit_lattice',
  dimension_spotlight: 'arc_burst',
  signal_aura: 'void_blobs',
  legend_mark: 'hex_weave',
  apex_signature: 'drip_cascade',
};

export const BADGE_SELECT_OPTIONS = [
  { id: 'signal_mark', unlockId: 'signal_mark', label: 'Signal Mark' },
  { id: 'legend_mark', unlockId: 'legend_mark', label: 'Legend Mark' },
  { id: 'apex_signature', unlockId: 'apex_signature', label: 'Apex Signature' },
] as const;

export function defaultProgressionCosmetics(): ProgressionCosmeticsPrefs {
  return {
    activeBadgeId: null,
    accentSource: 'off',
    spotlightDimension: null,
    auraEnabled: false,
  };
}

export function unlockIdSet(unlocked: Array<{ id: string }> | undefined) {
  return new Set((unlocked || []).map(item => item.id));
}