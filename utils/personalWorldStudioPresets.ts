import type { ProfileThemeTokens } from '../profileV2Themes';

export interface PersonalWorldStudioPreset {
  id: string;
  label: string;
  hint: string;
  tokens: Partial<ProfileThemeTokens>;
}

/** Quick atmosphere + layout presets — inspiration from staging showcase worlds. */
export const PERSONAL_WORLD_STUDIO_PRESETS: PersonalWorldStudioPreset[] = [
  {
    id: 'neon-parlor',
    label: 'Neon parlor',
    hint: 'Gallery grid · display type · glow',
    tokens: {
      fontFamily: 'display',
      layoutStyle: 'masonry',
      spacing: 'comfortable',
      borderStyle: 'glow',
      borderRadius: 'medium',
      effectIntensity: 'medium',
      animations: true,
      glowEffects: true,
      scanlines: false,
    },
  },
  {
    id: 'gold-archive',
    label: 'Gold archive',
    hint: 'Left rail · serif · spacious',
    tokens: {
      fontFamily: 'serif',
      layoutStyle: 'sidebar-left',
      spacing: 'spacious',
      borderStyle: 'double',
      borderRadius: 'large',
      effectIntensity: 'low',
      animations: true,
      glowEffects: true,
      scanlines: false,
    },
  },
  {
    id: 'binary-ops',
    label: 'Binary ops',
    hint: 'Matrix scan · mono · compact',
    tokens: {
      fontFamily: 'mono',
      layoutStyle: 'single',
      spacing: 'compact',
      borderStyle: 'minimal',
      borderRadius: 'none',
      effectIntensity: 'off',
      animations: false,
      glowEffects: false,
      scanlines: true,
    },
  },
];