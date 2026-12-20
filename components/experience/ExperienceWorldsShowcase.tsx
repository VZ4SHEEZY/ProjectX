import React, { useMemo, useState } from 'react';
import ProfileV2Modules from '../ProfileV2Modules';
import { factionVisualClass, profileThemeStyle } from '../../profileV2Themes';
import {
  PERSONAL_WORLD_EXAMPLES,
  themeForExample,
  type ExamplePersonalWorld,
} from '../../utils/personalWorldExamples';
import {
  VIEWER_STATE_OPTIONS,
  previewModulesForViewer,
  type ProfileViewerState,
} from '../../utils/profileViewerState';
import { OsWindow, PhosphorButton } from './retro';

export const ExperienceWorldsShowcase: React.FC = () => {
  const [activeId, setActiveId] = useState(PERSONAL_WORLD_EXAMPLES[0].id);
  const [viewer, setViewer] = useState<ProfileViewerState>('visitor');
  const example = useMemo(
    () => PERSONAL_WORLD_EXAMPLES.find(e => e.id === activeId) || PERSONAL_WORLD_EXAMPLES[0],
    [activeId],
  );
  const theme = useMemo(() => themeForExample(example), [example]);
  const modules = useMemo(
    () => previewModulesForViewer(example.modules, viewer),
    [example, viewer],
  );

  return (
    <div className="personal-world personal-world--myspace experience-v2" data-testid="experience-preview-worlds">
      <div className="pw-atmosphere" aria-hidden />
      <OsWindow title="Example worlds" emoji="🪐">
        <p className="xp-muted text-xs px-1 mb-3">
          Three layout personalities — masonry neon, sidebar archive, optional terminal skin. Toggle viewer state to see locked modules.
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
        <label className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-gray-400 mb-3">
          Viewer
          <select
            aria-label="Example viewer state"
            value={viewer}
            onChange={e => setViewer(e.target.value as ProfileViewerState)}
          >
            {VIEWER_STATE_OPTIONS.filter(o => o.id !== 'owner' && o.id !== 'admin').map(opt => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <WorldPreview example={example} theme={theme} modules={modules} />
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
  modules: ReturnType<typeof previewModulesForViewer>;
}> = ({ example, theme, modules }) => (
  <article
    className={`pw-example-card profile-v2-page profile-layout-${theme.layoutStyle} ${factionVisualClass(example.faction)} ${example.shellTheme === 'terminal' ? 'personal-world--terminal' : ''} ${theme.glowEffects ? 'profile-glow' : ''}`}
    style={profileThemeStyle(theme)}
    data-testid="world-example-preview"
  >
    <header className="p-3 border-b border-white/10">
      <h2 className="text-sm font-bold text-white">{example.title}</h2>
      <p className="text-[10px] text-gray-500">{example.tagline}</p>
    </header>
    <div className="p-3 max-h-[70vh] overflow-y-auto">
      <ProfileV2Modules
        modules={modules}
        userId={`example-${example.id}`}
        owner={example.owner}
        posts={[]}
        preview
      />
    </div>
  </article>
);