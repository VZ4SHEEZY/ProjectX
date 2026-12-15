import type { ProgressionUnlock } from '../components/ProgressionPanel';

export function progressionUnlockClassNames(unlocks: ProgressionUnlock[]): string {
  const ids = new Set(unlocks.map(u => u.id));
  const classes: string[] = [];
  if (ids.has('signal_mark')) classes.push('progression-cosmetic-signal-mark');
  if (ids.has('profile_accent') || ids.has('apex_signature')) classes.push('progression-cosmetic-profile-accent');
  if (ids.has('signal_aura')) classes.push('progression-cosmetic-signal-aura');
  if (ids.has('legend_mark')) classes.push('progression-cosmetic-legend-mark');
  return classes.join(' ');
}