import React, { useCallback, useEffect, useState } from 'react';
import ProfileV2Modules, { ProfileV2Module } from '../ProfileV2Modules';
import { factionVisualClass, profileThemeStyle, resolveProfileTheme } from '../../profileV2Themes';
import {
  PERSONAL_WORLD_EXAMPLES,
  themeForExample,
  type ExamplePersonalWorld,
} from '../../utils/personalWorldExamples';
import { OsWindow, PhosphorButton } from './retro';
import { profileAPI } from '../../services/api';
import { themeWithProgressionAccent, normalizeCosmeticsPrefs } from '../../utils/applyProgressionCosmetics';
import {
  atmosphereFromThemeTokens,
  personalWorldAtmosphereClass,
} from '../../utils/personalWorldAtmosphere';

type LoadedWorld = {
  example: ExamplePersonalWorld;
  layout: Record<string, unknown> | null;
  modules: ProfileV2Module[];
  owner: Record<string, unknown>;
  posts: unknown[];
  error?: string;
};

export const ExperienceWorldsShowcase: React.FC = () => {
  const [activeId, setActiveId] = useState(PERSONAL_WORLD_EXAMPLES[0].id);
  const [worlds, setWorlds] = useState<Record<string, LoadedWorld>>({});
  const [seedHint, setSeedHint] = useState<string | null>(null);

  const loadWorld = useCallback(async (example: ExamplePersonalWorld) => {
    try {
      const res = await profileAPI.getPublic(example.stagingUsername);
      const data = res.data?.data || {};
      setWorlds(prev => ({
        ...prev,
        [example.id]: {
          example,
          layout: data.layout || null,
          modules: (data.modules || []) as ProfileV2Module[],
          owner: { ...(data.owner || {}), ...(data.profile || {}) },
          posts: data.posts || [],
        },
      }));
    } catch {
      setWorlds(prev => ({
        ...prev,
        [example.id]: {
          example,
          layout: null,
          modules: example.modules,
          owner: example.owner,
          posts: [],
          error: 'Run npm run staging:personal-worlds:seed on staging API',
        },
      }));
      setSeedHint('Staging showcase accounts missing — operator: npm run staging:personal-worlds:seed');
    }
  }, []);

  useEffect(() => {
    PERSONAL_WORLD_EXAMPLES.forEach(ex => {
      void loadWorld(ex);
    });
  }, [loadWorld]);

  const active = worlds[activeId] || {
    example: PERSONAL_WORLD_EXAMPLES.find(e => e.id === activeId)!,
    layout: null,
    modules: PERSONAL_WORLD_EXAMPLES[0].modules,
    owner: PERSONAL_WORLD_EXAMPLES[0].owner,
    posts: [],
  };

  const layoutTheme = (active.layout?.theme as Record<string, unknown>) || {};
  const fallbackTheme = themeForExample(active.example);
  const cosmetics = normalizeCosmeticsPrefs(
    (active.layout as { progressionCosmetics?: Record<string, unknown> } | null)?.progressionCosmetics,
  );
  const theme = themeWithProgressionAccent(
    resolveProfileTheme(
      String(active.owner.faction || active.example.faction),
      (active.layout?.factionStarterTheme as 'full' | 'partial' | 'off') || 'full',
      { ...fallbackTheme, ...layoutTheme },
    ),
    cosmetics,
  );

  return (
    <div className="personal-world personal-world--expressive experience-v2" data-testid="experience-preview-worlds">
      <div className="pw-atmosphere" aria-hidden />
      <OsWindow title="Example worlds (live staging)" emoji="🪐">
        {seedHint && <p className="text-xs text-amber-300 mb-2">{seedHint}</p>}
        <p className="xp-muted text-xs px-1 mb-3">
          Each example is a live staging profile with its own layout, colors, and modules. Open a profile link to experience it as a guest or with your account.
        </p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PERSONAL_WORLD_EXAMPLES.map(card => (
            <button
              key={card.id}
              type="button"
              className={`pw-chip ${card.id === activeId ? 'pw-chip--active' : ''}`}
              onClick={() => setActiveId(card.id)}
              data-testid={`world-example-${card.id}`}
            >
              {card.title}
            </button>
          ))}
        </div>
        <WorldPreview
          example={active.example}
          theme={theme}
          modules={active.modules}
          owner={active.owner}
          posts={active.posts as never[]}
          layoutStyle={String(theme.layoutStyle)}
        />
        <ul className="text-[10px] text-gray-400 mt-3 space-y-1">
          {PERSONAL_WORLD_EXAMPLES.map(ex => (
            <li key={ex.id}>
              <a className="text-[#39FF14] underline" href={`/user/${ex.stagingUsername}`}>
                @{ex.stagingUsername}
              </a>
              {' '}
              — public profile (use review52 or logged-out for visitor tests)
            </li>
          ))}
        </ul>
        <div className="xp-cta-row mt-4">
          <PhosphorButton variant="primary" href="/experience-preview/profile">
            Your Personal World →
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/profile">
            Classic profile
          </PhosphorButton>
        </div>
      </OsWindow>
    </div>
  );
};

const WorldPreview: React.FC<{
  example: ExamplePersonalWorld;
  theme: ReturnType<typeof themeForExample>;
  modules: ProfileV2Module[];
  owner: Record<string, unknown>;
  posts: never[];
  layoutStyle: string;
}> = ({ example, theme, modules, owner, posts, layoutStyle }) => (
  <article
    className={`pw-example-card profile-v2-page profile-layout-${layoutStyle} ${factionVisualClass(example.faction)} ${personalWorldAtmosphereClass(atmosphereFromThemeTokens(theme))} ${theme.glowEffects ? 'profile-glow' : ''}`}
    style={profileThemeStyle(theme)}
    data-testid="world-example-preview"
  >
    <header className="p-3 border-b border-white/10">
      <h2 className="text-sm font-bold text-white">{example.title}</h2>
      <p className="text-[10px] text-gray-500">{example.tagline}</p>
      <p className="text-[10px] text-[#39FF14]/80 mt-1">Layout: {layoutStyle}</p>
    </header>
    <div className="p-3 max-h-[70vh] overflow-y-auto">
      <ProfileV2Modules
        modules={modules.filter(m => m.enabled !== false)}
        userId={String(owner._id || `example-${example.id}`)}
        owner={owner}
        posts={posts}
        preview
      />
    </div>
  </article>
);