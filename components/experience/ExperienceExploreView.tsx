import React, { lazy, Suspense } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import type { User } from '../../types';

const ExplorePage = lazy(() => import('../ExplorePage'));

interface Props {
  user: User;
  onCreatorClick: (username: string) => void;
  onCommentClick: (postId: string) => void;
}

export const ExperienceExploreView: React.FC<Props> = ({
  user,
  onCreatorClick,
  onCommentClick,
}) => (
  <OsWindow title="Archive scanner" emoji="🔍" data-testid="experience-explore-window">
    <div className="xp-explore-toolbar">
      <p className="xp-explore-toolbar__hint">
        Memories & creators — tap a Drip to reveal 🫧
      </p>
      <PhosphorButton variant="ghost" href="/factions">
        Factions ⚙️
      </PhosphorButton>
    </div>
    <div className="xp-explore-stage" data-testid="experience-preview-explore">
      <Suspense fallback={<div className="xp-loader"><div className="xp-loader__ring" /><p>Indexing…</p></div>}>
        <ExplorePage
          presentation="experience-v2"
          isAgeVerified={user.isAgeVerified || false}
          currentUser={user}
          onUsernameClick={onCreatorClick}
          onOpenFactions={() => window.location.assign('/factions')}
          onOpenPost={onCommentClick}
          onOpenOutrider={() => window.location.assign('/outrider')}
        />
      </Suspense>
    </div>
  </OsWindow>
);