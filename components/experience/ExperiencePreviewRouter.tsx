import React, { useEffect, useState } from 'react';
import '../../styles/experience-v2.css';
import { ExperienceShell, ExperiencePage } from './ExperienceShell';
import { ExperiencePreviewHub } from './ExperiencePreviewHub';
import { ExperienceDiscoverView } from './ExperienceDiscoverView';
import { ExperienceExploreView } from './ExperienceExploreView';
import { ExperienceProfileTerminal } from './ExperienceProfileTerminal';
import { User } from '../../types';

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

export const ExperiencePreviewRouter: React.FC<ExperiencePreviewRouterProps> = props => {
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

  if (page === 'discover') {
    return (
      <ExperienceShell active="discover">
        <ExperienceDiscoverView
          user={props.user}
          onTipClick={props.onTipClick}
          onCommentClick={props.onCommentClick}
          onCreatorClick={props.onCreatorClick}
        />
      </ExperienceShell>
    );
  }

  if (page === 'explore') {
    return (
      <ExperienceShell active="explore">
        <ExperienceExploreView
          user={props.user}
          onCreatorClick={props.onCreatorClick}
          onCommentClick={props.onCommentClick}
        />
      </ExperienceShell>
    );
  }

  if (page === 'profile') {
    return (
      <ExperienceShell active="profile">
        <ExperienceProfileTerminal user={props.user} onOpenProfileStudio={props.onOpenProfileStudio} />
      </ExperienceShell>
    );
  }

  return <ExperiencePreviewHub />;
};