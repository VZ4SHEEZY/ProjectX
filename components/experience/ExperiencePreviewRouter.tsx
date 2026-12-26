import React, { useEffect, useState } from 'react';
import '../../styles/experience-v2.css';
import '../../styles/personal-worlds.css';
import { ExperienceShell, ExperiencePage } from './ExperienceShell';
import type { ComposerStep } from '../postComposer/publishWizard';
import { ExperiencePreviewHub } from './ExperiencePreviewHub';
import { ExperienceDiscoverView } from './ExperienceDiscoverView';
import { ExperienceExploreView } from './ExperienceExploreView';
import { ExperiencePersonalWorldView } from './ExperiencePersonalWorldView';
import { ExperienceWorldsShowcase } from './ExperienceWorldsShowcase';
import { ExperienceCreatorStudioView } from './ExperienceCreatorStudioView';
import DripAdvancedGallery from '../drip/DripAdvancedGallery';
import { User } from '../../types';

type PreviewRoute = ExperiencePage | 'drip-lab' | 'worlds' | 'creator';

function parseExperiencePage(): PreviewRoute {
  const segments = window.location.pathname.split('/').filter(Boolean);
  if (segments[0] !== 'experience-preview') return 'hub';
  const sub = segments[1];
  if (sub === 'discover' || sub === 'explore' || sub === 'profile') return sub;
  if (sub === 'drip-lab') return 'drip-lab';
  if (sub === 'worlds') return 'worlds';
  if (sub === 'creator') return 'creator';
  return 'hub';
}

interface ExperiencePreviewRouterProps {
  user: User;
  onCommentClick: (postId: string) => void;
  onTipClick: (creatorId: string) => void;
  onCreatorClick: (username: string) => void;
  onOpenProfileStudio: () => void;
  onOpenProfileStudioModules?: () => void;
  onOpenCreatorStudio?: () => void;
  onOpenComposer: (editPostId?: string, step?: ComposerStep) => void;
  onOpenSubscriptionTiers: () => void;
  onOpenAdmin?: () => void;
  onUserRefresh: () => Promise<void>;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onOpenSettings?: () => void;
  composerStep?: ComposerStep;
}

export const ExperiencePreviewRouter: React.FC<ExperiencePreviewRouterProps> = props => {
  const [page, setPage] = useState<PreviewRoute>(parseExperiencePage);
  const shellChrome = {
    unreadNotifications: props.unreadNotifications ?? 0,
    onOpenNotifications: props.onOpenNotifications,
    onOpenSettings: props.onOpenSettings,
    onCreate: () => props.onOpenComposer(),
  };

  useEffect(() => {
    const onPop = () => setPage(parseExperiencePage());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  if (page === 'hub' && (path === '/experience-preview' || path === '/experience-preview/')) {
    return (
      <ExperiencePreviewHub
        onOpenSettings={props.onOpenSettings}
      />
    );
  }

  if (page === 'discover') {
    return (
      <ExperienceShell active="discover" {...shellChrome}>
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
      <ExperienceShell active="explore" {...shellChrome}>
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
      <ExperienceShell active="profile" {...shellChrome}>
        <ExperiencePersonalWorldView
          user={props.user}
          onOpenProfileStudio={props.onOpenProfileStudio}
          onOpenProfileStudioModules={props.onOpenProfileStudioModules}
          onOpenCreatorStudio={() => {
            if (props.onOpenCreatorStudio) props.onOpenCreatorStudio();
            else window.location.assign('/experience-preview/creator');
          }}
          onOpenAdmin={props.onOpenAdmin}
          onTip={props.onTipClick}
        />
      </ExperienceShell>
    );
  }

  if (page === 'worlds') {
    return (
      <ExperienceShell active="profile" {...shellChrome}>
        <ExperienceWorldsShowcase />
      </ExperienceShell>
    );
  }

  if (page === 'creator') {
    return (
      <ExperienceShell active="creator" {...shellChrome}>
        <ExperienceCreatorStudioView
          user={props.user}
          onUserRefresh={props.onUserRefresh}
          onOpenComposer={props.onOpenComposer}
          onOpenProfileStudio={props.onOpenProfileStudio}
          onOpenTiers={props.onOpenSubscriptionTiers}
          composerStep={props.composerStep}
          onJourneyStep={(step) => props.onOpenComposer(undefined, step)}
        />
      </ExperienceShell>
    );
  }

  if (page === 'drip-lab') {
    return (
      <div className="experience-v2 min-h-screen bg-[#050505]" data-testid="experience-preview-drip-lab">
        <DripAdvancedGallery />
      </div>
    );
  }

  return <ExperiencePreviewHub />;
};