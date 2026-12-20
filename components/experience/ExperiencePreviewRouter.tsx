import React, { lazy, Suspense, useEffect, useState } from 'react';
import '../../styles/experience-v2.css';
import { ExperienceShell, ExperiencePage } from './ExperienceShell';
import { ExperiencePreviewHub } from './ExperiencePreviewHub';
import { User } from '../../types';

const VideoFeed = lazy(() => import('../Feed'));
const ExplorePage = lazy(() => import('../ExplorePage'));
const ProgressionPanel = lazy(() => import('../ProgressionPanel'));
const ParticipationLedgerPanel = lazy(() => import('../ParticipationLedgerPanel'));

function parseExperiencePage(): ExperiencePage {
  const segments = window.location.pathname.split('/').filter(Boolean);
  if (segments[0] !== 'experience-preview') return 'hub';
  const sub = segments[1];
  if (sub === 'discover' || sub === 'explore' || sub === 'profile') return sub;
  return 'hub';
}

interface ExperiencePreviewRouterProps {
  user: User;
  onCommentClick: (postId: string) => void;
  onTipClick: (creatorId: string) => void;
  onCreatorClick: (username: string) => void;
  onOpenProfileStudio: () => void;
}

export const ExperiencePreviewRouter: React.FC<ExperiencePreviewRouterProps> = ({
  user,
  onCommentClick,
  onTipClick,
  onCreatorClick,
  onOpenProfileStudio,
}) => {
  const [page, setPage] = useState<ExperiencePage>(parseExperiencePage);

  useEffect(() => {
    const onPop = () => setPage(parseExperiencePage());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  if (page === 'hub' && (path === '/experience-preview' || path === '/experience-preview/')) {
    return <ExperiencePreviewHub />;
  }

  const fallback = (
    <div className="xp-hub">
      <p className="xp-muted animate-pulse">Loading…</p>
    </div>
  );

  if (page === 'discover') {
    return (
      <ExperienceShell active="discover">
        <section className="xp-embed" data-testid="experience-preview-discover">
          <Suspense fallback={fallback}>
            <VideoFeed
              currentUser={user}
              activeTab="discover"
              onTipClick={onTipClick}
              onCommentClick={onCommentClick}
              onCreatorClick={onCreatorClick}
              onCreate={() => window.location.assign('/feed')}
            />
          </Suspense>
        </section>
      </ExperienceShell>
    );
  }

  if (page === 'explore') {
    return (
      <ExperienceShell active="explore">
        <section className="xp-embed" data-testid="experience-preview-explore">
          <Suspense fallback={fallback}>
            <ExplorePage
              isAgeVerified={user.isAgeVerified || false}
              currentUser={user}
              onUsernameClick={onCreatorClick}
              onOpenFactions={() => window.location.assign('/factions')}
              onOpenPost={onCommentClick}
              onOpenOutrider={() => window.location.assign('/outrider')}
            />
          </Suspense>
        </section>
      </ExperienceShell>
    );
  }

  if (page === 'profile') {
    return (
      <ExperienceShell active="profile">
        <div data-testid="experience-preview-profile">
          <ProfileHero user={user} onOpenProfileStudio={onOpenProfileStudio} />
          <div className="max-w-3xl mx-auto px-4 pb-24 space-y-4">
            <Suspense fallback={fallback}>
              <ProgressionPanel userId={user.id} />
              <ParticipationLedgerPanel ownProfile />
            </Suspense>
          </div>
        </div>
      </ExperienceShell>
    );
  }

  return <ExperiencePreviewHub />;
};

function ProfileHero({
  user,
  onOpenProfileStudio,
}: {
  user: User;
  onOpenProfileStudio: () => void;
}) {
  return (
    <div className="xp-profile-hero">
      <div className="xp-avatar-ring">
        <img src={user.avatar} alt="" />
      </div>
      <div>
        <h1 className="xp-display text-2xl">{user.username}</h1>
        <p className="xp-muted mt-1">{user.bio || 'Participate to grow your signal.'}</p>
        <p className="xp-progress-chip mt-3">{user.faction}</p>
        <div className="xp-cta-row">
          <button type="button" className="xp-btn xp-btn-primary" onClick={onOpenProfileStudio}>
            Customize profile
          </button>
          <a className="xp-btn xp-btn-ghost" href="/profile">
            Classic profile
          </a>
        </div>
      </div>
    </div>
  );
}