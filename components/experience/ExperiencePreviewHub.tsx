import React, { useEffect, useState } from 'react';
import { ExperienceShell } from './ExperienceShell';
import { MatrixLogo, PhosphorButton } from './retro';
import {
  isExperiencePreviewMobileNavEnabled,
  onExperiencePreviewMobileNavChange,
} from '../../utils/experiencePreviewOptIn';

interface HubProps {
  onOpenSettings?: () => void;
}

export const ExperiencePreviewHub: React.FC<HubProps> = ({ onOpenSettings }) => {
  const [mobileNavOn, setMobileNavOn] = useState(() => isExperiencePreviewMobileNavEnabled());

  useEffect(() => onExperiencePreviewMobileNavChange(() => setMobileNavOn(isExperiencePreviewMobileNavEnabled())), []);

  return (
  <ExperienceShell active="hub" onOpenSettings={onOpenSettings}>
    <div className="xp-hub" data-testid="experience-preview-hub">
      <div className="xp-card">
        <MatrixLogo href="/experience-preview" className="xp-display text-lg mb-3 block" />
        <p className="xp-progress-chip">Experience overhaul · staging 🧪</p>
        <h1 className="xp-display text-2xl md:text-3xl mt-4 mb-2">
          Dystopian OS for real friends
        </h1>
        <p className="xp-muted">
          1984 Mac clarity × Matrix phosphor × Blade Runner depth × dieselpunk steel. Emoji welcome
          👋 — classic UI stays at <a href="/feed">/feed</a> until you approve.
        </p>
        {!mobileNavOn && onOpenSettings && (
          <p className="xp-opt-in-hint md:hidden" data-testid="experience-preview-opt-in-hint">
            Prefer this shell on mobile?{' '}
            <button type="button" className="xp-opt-in-hint__link" onClick={onOpenSettings}>
              Enable in Settings → Appearance
            </button>
          </p>
        )}
      </div>

      <div className="xp-card">
        <h2>Prototype apps</h2>
        <p className="xp-muted">Live data, new chrome only on these routes.</p>
        <div className="xp-cta-row">
          <PhosphorButton variant="primary" href="/experience-preview/discover">
            📺 Discover
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/explore">
            🫧 Explore
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/profile">
            🌍 Personal World
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/worlds">
            🪐 Example worlds
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/creator">
            📼 Creator Studio
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/drip-lab">
            🫧 Drip lab
          </PhosphorButton>
        </div>
      </div>

      <div className="xp-card">
        <h2>Compare</h2>
        <p className="xp-muted mb-3">
          Before: docs/screenshots/experience-overhaul/before/ · After: …/after/
        </p>
        <PhosphorButton variant="ghost" href="/feed">
          Open classic shell
        </PhosphorButton>
      </div>
    </div>
  </ExperienceShell>
  );
};