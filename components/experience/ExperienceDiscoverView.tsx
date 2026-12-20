import React, { lazy, Suspense, useState } from 'react';
import { OsWindow, PhosphorSegment } from './retro';
import type { User } from '../../types';

const VideoFeed = lazy(() => import('../Feed'));

type FeedTab = 'discover' | 'following' | 'faction';

const TABS: { value: FeedTab; label: string; emoji: string }[] = [
  { value: 'discover', label: 'For you', emoji: '📡' },
  { value: 'following', label: 'Following', emoji: '🤝' },
  { value: 'faction', label: 'Faction', emoji: '⚙️' },
];

interface Props {
  user: User;
  onTipClick: (id: string) => void;
  onCommentClick: (postId: string) => void;
  onCreatorClick: (username: string) => void;
}

export const ExperienceDiscoverView: React.FC<Props> = ({
  user,
  onTipClick,
  onCommentClick,
  onCreatorClick,
}) => {
  const [tab, setTab] = useState<FeedTab>('discover');

  return (
    <OsWindow title="Broadcast channel" emoji="📺" data-testid="experience-discover-window">
      <PhosphorSegment<FeedTab>
        aria-label="Feed source"
        options={TABS}
        value={tab}
        onChange={setTab}
      />
      <div className="xp-feed-stage" data-testid="experience-preview-discover">
        <Suspense fallback={<XpLoader />}>
          <VideoFeed
            presentation="experience-v2"
            currentUser={user}
            activeTab={tab}
            onTabChange={setTab}
            onTipClick={onTipClick}
            onCommentClick={onCommentClick}
            onCreatorClick={onCreatorClick}
            onCreate={() => window.location.assign('/feed')}
            onDiscoverPeople={() => window.location.assign('/experience-preview/explore')}
            onDiscoverFactions={() => window.location.assign('/factions')}
          />
        </Suspense>
      </div>
    </OsWindow>
  );
};

const XpLoader = () => (
  <div className="xp-loader" role="status">
    <div className="xp-loader__ring" />
    <p>Syncing transmissions…</p>
  </div>
);