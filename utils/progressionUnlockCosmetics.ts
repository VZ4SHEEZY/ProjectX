import type { ProgressionUnlock } from '../components/ProgressionPanel';
import { progressionCosmeticClassNames, normalizeCosmeticsPrefs } from './applyProgressionCosmetics';
import type { ProgressionCosmeticsPrefs } from './progressionUnlockCatalog';

/** @deprecated Prefer applyProgressionCosmetics with saved layout prefs */
export function progressionUnlockClassNames(
  unlocks: ProgressionUnlock[],
  prefs?: Partial<ProgressionCosmeticsPrefs> | null,
): string {
  if (prefs) return progressionCosmeticClassNames(normalizeCosmeticsPrefs(prefs), unlocks);
  const ids = new Set(unlocks.map(u => u.id));
  const synthetic: ProgressionCosmeticsPrefs = {
    activeBadgeId: ids.has('legend_mark') ? 'legend_mark' : ids.has('signal_mark') ? 'signal_mark' : null,
    accentSource: ids.has('apex_signature') ? 'apex' : ids.has('profile_accent') ? 'progression' : 'off',
    spotlightDimension: null,
    auraEnabled: ids.has('signal_aura'),
  };
  return progressionCosmeticClassNames(synthetic, unlocks);
}