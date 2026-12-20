import React, { lazy, Suspense } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import type { User } from '../../types';

const ProgressionPanel = lazy(() => import('../ProgressionPanel'));
const ParticipationLedgerPanel = lazy(() => import('../ParticipationLedgerPanel'));

interface Props {
  user: User;
  onOpenProfileStudio: () => void;
}

const ModuleLoader = () => (
  <div className="xp-loader xp-loader--compact" role="status">
    <div className="xp-loader__ring" />
  </div>
);

export const ExperienceProfileTerminal: React.FC<Props> = ({ user, onOpenProfileStudio }) => (
  <div className="xp-terminal-wrap" data-testid="experience-preview-profile">
    <OsWindow title={`~/users/${user.username}`} emoji="🖥️">
      <div className="xp-terminal-hero">
        <div className="xp-avatar-ring">
          <img src={user.avatar} alt="" />
        </div>
        <div className="xp-terminal-hero__copy">
          <h1 className="xp-display text-xl md:text-2xl">
            {user.username} <span aria-hidden>✨</span>
          </h1>
          <p className="xp-muted">{user.bio || 'Your terminal awaits customization.'}</p>
          <p className="xp-progress-chip mt-2">
            {user.faction} {user.zodiacSign ? `· ${user.zodiacSign}` : ''}
          </p>
          <div className="xp-cta-row">
            <PhosphorButton variant="primary" onClick={onOpenProfileStudio}>
              Customize 🎨
            </PhosphorButton>
            <PhosphorButton variant="ghost" href="/profile">
              Classic view
            </PhosphorButton>
          </div>
        </div>
      </div>
      <Suspense fallback={<ModuleLoader />}>
        <div className="xp-terminal-modules">
          <ProgressionPanel userId={user.id} />
          <ParticipationLedgerPanel ownProfile />
        </div>
      </Suspense>
    </OsWindow>
  </div>
);