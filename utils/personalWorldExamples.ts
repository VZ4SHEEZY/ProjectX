import type { ProfileThemeTokens } from '../profileV2Themes';
import { resolveProfileTheme } from '../profileV2Themes';
import type { ProfileV2Module } from '../components/ProfileV2Modules';

export interface ExamplePersonalWorld {
  id: string;
  /** Staging demo user created by `staging:personal-worlds:seed` */
  stagingUsername: string;
  title: string;
  tagline: string;
  faction: string;
  shellTheme: 'myspace' | 'terminal';
  layoutStyle: ProfileThemeTokens['layoutStyle'];
  owner: Record<string, unknown>;
  modules: ProfileV2Module[];
}

const baseModules = (extra: ProfileV2Module[] = []): ProfileV2Module[] => [
  { _id: 'ex-id', type: 'identity', position: 0, config: { tagline: '' } },
  { _id: 'ex-bio', type: 'bio', position: 1, config: {} },
  { _id: 'ex-faction', type: 'faction', position: 2, config: {} },
  { _id: 'ex-friends', type: 'top_friends', position: 3, config: {} },
  { _id: 'ex-posts', type: 'posts', position: 4, config: {} },
  ...extra,
];

export const PERSONAL_WORLD_EXAMPLES: ExamplePersonalWorld[] = [
  {
    id: 'neon-parlor',
    stagingUsername: 'pw_neon_parlor',
    title: 'Neon Parlor',
    tagline: 'MySpace energy · phosphor nights',
    faction: 'Neon Wraith',
    shellTheme: 'myspace',
    layoutStyle: 'masonry',
    owner: {
      username: 'neon_parlor',
      displayName: 'Rae /// Neon Parlor',
      avatar: 'https://cyberdope-staging.vercel.app/favicon.ico',
      bio: 'Custom backgrounds, loud colors, and a Top 8 that actually means something. 🫧✨',
      faction: 'Neon Wraith',
      isCreator: true,
      isVerified: true,
    },
    modules: baseModules([
      { _id: 'ex-creator', type: 'creator_summary', position: 5, config: { heading: 'Signals from the parlor' } },
      { _id: 'ex-links', type: 'links', position: 6, config: {} },
    ]),
  },
  {
    id: 'gold-archive',
    stagingUsername: 'pw_gold_archive',
    title: 'Gold Archive',
    tagline: 'Serif luxury · subscriber shrine',
    faction: 'Gold Syndicate',
    shellTheme: 'myspace',
    layoutStyle: 'sidebar-left',
    owner: {
      username: 'gold_archive',
      displayName: 'Sable Gold Archive',
      avatar: 'https://cyberdope-staging.vercel.app/favicon.ico',
      bio: 'Museum walls for patrons. Premium grid up top, free teasers below. 👑',
      faction: 'Gold Syndicate',
      isCreator: true,
    },
    modules: baseModules([
      { _id: 'ex-media', type: 'media', position: 5, config: { limit: 9 } },
      { _id: 'ex-creator', type: 'creator_summary', position: 6, config: { subscriberOnly: true } },
    ]),
  },
  {
    id: 'terminal-ops',
    stagingUsername: 'pw_binary_ops',
    title: 'Terminal Ops',
    tagline: 'Optional phosphor shell — not mandatory',
    faction: 'Binary Ghost',
    shellTheme: 'terminal',
    layoutStyle: 'single',
    owner: {
      username: 'binary_ops',
      displayName: 'OPS//BINARY',
      avatar: 'https://cyberdope-staging.vercel.app/favicon.ico',
      bio: 'Same Personal World modules — terminal skin for operators who want it. 🖥️',
      faction: 'Binary Ghost',
      isCreator: false,
    },
    modules: baseModules([{ _id: 'ex-links', type: 'links', position: 5, config: {} }]),
  },
];

export function themeForExample(example: ExamplePersonalWorld): ProfileThemeTokens {
  const custom: Partial<ProfileThemeTokens> = { layoutStyle: example.layoutStyle };
  if (example.shellTheme === 'myspace') {
    custom.spacing = 'spacious';
    custom.borderRadius = 'large';
    custom.glowEffects = true;
  } else {
    custom.fontFamily = 'mono';
    custom.scanlines = true;
    custom.spacing = 'compact';
  }
  return resolveProfileTheme(example.faction, 'full', custom);
}