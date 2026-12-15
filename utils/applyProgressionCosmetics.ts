import type { ProfileThemeTokens } from '../profileV2Themes';
import {
  BADGE_SELECT_OPTIONS,
  PROGRESSION_UNLOCK_CATALOG,
  type ProgressionCosmeticsPrefs,
  defaultProgressionCosmetics,
  unlockIdSet,
} from './progressionUnlockCatalog';
import type { ProgressionUnlock } from '../components/ProgressionPanel';

export type ProgressionBadgePresentation = { id: string; name: string };

function badgeLabel(badgeId: string): string | null {
  const option = BADGE_SELECT_OPTIONS.find(item => item.id === badgeId);
  if (option) return option.label;
  const unlock = PROGRESSION_UNLOCK_CATALOG.find(item => item.id === badgeId);
  return unlock?.name || null;
}

export function normalizeCosmeticsPrefs(raw?: Partial<ProgressionCosmeticsPrefs> | null): ProgressionCosmeticsPrefs {
  return { ...defaultProgressionCosmetics(), ...(raw || {}) };
}

export function badgeFromStoredLayout(layout?: { progressionCosmetics?: ProgressionCosmeticsPrefs | null } | null): ProgressionBadgePresentation | null {
  const badgeId = layout?.progressionCosmetics?.activeBadgeId;
  if (!badgeId) return null;
  const name = badgeLabel(badgeId);
  return name ? { id: badgeId, name } : null;
}

export function badgePresentation(
  prefs: ProgressionCosmeticsPrefs,
  unlocked?: ProgressionUnlock[],
): ProgressionBadgePresentation | null {
  const ids = unlockIdSet(unlocked);
  const badgeId = prefs.activeBadgeId;
  if (!badgeId || !ids.has(badgeId)) return null;
  const name = badgeLabel(badgeId);
  return name ? { id: badgeId, name } : null;
}

export function themeWithProgressionAccent(
  theme: ProfileThemeTokens,
  prefs: ProgressionCosmeticsPrefs,
  unlocked?: ProgressionUnlock[],
): ProfileThemeTokens {
  const ids = unlockIdSet(unlocked);
  if (prefs.accentSource === 'progression' && ids.has('profile_accent')) {
    return { ...theme, secondaryColor: '#ff4fd8', glowEffects: true };
  }
  if (prefs.accentSource === 'apex' && ids.has('apex_signature')) {
    return { ...theme, secondaryColor: '#ffd166', accentColor: '#fff0a6', borderStyle: 'double', glowEffects: true };
  }
  return theme;
}

export function progressionCosmeticClassNames(
  prefs: ProgressionCosmeticsPrefs,
  unlocked?: ProgressionUnlock[],
): string {
  const ids = unlockIdSet(unlocked);
  const classes: string[] = [];
  if (badgePresentation(prefs, unlocked)) classes.push('progression-cosmetic-signal-mark');
  if (prefs.accentSource !== 'off' && (ids.has('profile_accent') || ids.has('apex_signature'))) {
    classes.push('progression-cosmetic-profile-accent');
  }
  if (prefs.auraEnabled && ids.has('signal_aura')) classes.push('progression-cosmetic-signal-aura');
  if (prefs.activeBadgeId === 'legend_mark' && ids.has('legend_mark')) classes.push('progression-cosmetic-legend-mark');
  if (prefs.accentSource === 'apex' && ids.has('apex_signature')) classes.push('progression-cosmetic-apex-signature');
  return classes.join(' ');
}