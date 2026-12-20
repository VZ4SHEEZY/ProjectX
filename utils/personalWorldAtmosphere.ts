import type { ProfileThemeTokens } from '../profileV2Themes';

/** Visual atmosphere derived from saved profile theme tokens — not a user-facing "mode". */
export type PersonalWorldAtmosphere = 'expressive' | 'matrix';

export function atmosphereFromThemeTokens(
  theme?: Partial<ProfileThemeTokens> | Record<string, unknown> | null,
): PersonalWorldAtmosphere {
  if (!theme) return 'expressive';
  const scanlines = Boolean(theme.scanlines);
  const font = String(theme.fontFamily || '');
  const mono = font === 'mono' || font === 'monospace';
  if (scanlines && (mono || theme.glowEffects === false)) return 'matrix';
  return 'expressive';
}

export function personalWorldAtmosphereClass(atmosphere: PersonalWorldAtmosphere): string {
  return atmosphere === 'matrix' ? 'personal-world--matrix' : 'personal-world--expressive';
}

/** @deprecated Renamed presets — map legacy example hints */
export function atmosphereFromExamplePreset(preset?: 'expressive' | 'matrix' | 'myspace' | 'terminal'): PersonalWorldAtmosphere {
  if (preset === 'matrix' || preset === 'terminal') return 'matrix';
  return 'expressive';
}