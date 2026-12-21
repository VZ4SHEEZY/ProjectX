import React, { lazy, Suspense, useState } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import type { User } from '../../types';

const CreatorStudio = lazy(() => import('../CreatorStudio'));

interface Props {
  user: User;
  onUserRefresh: () => Promise<void>;
  onOpenComposer: (editPostId?: string) => void;
  onOpenProfileStudio: () => void;
  onOpenTiers: () => void;
}

export const ExperienceCreatorStudioView: React.FC<Props> = ({
  user,
  onUserRefresh,
  onOpenComposer,
  onOpenProfileStudio,
  onOpenTiers,
}) => {
  return (
    <div className="experience-v2" data-testid="experience-preview-creator-studio">
      <OsWindow title="Creator Studio" emoji="📼">
        <p className="text-xs text-gray-400 mb-3">
          <strong className="text-[#39FF14]">New post</strong> for upload → publish · <strong>Composer</strong> on any library row to reopen editing.
        </p>
        <div className="flex flex-wrap gap-2 mb-3 text-xs">
          <PhosphorButton variant="primary" onClick={() => onOpenComposer()}>
            New post 📤
          </PhosphorButton>
          <PhosphorButton variant="ghost" onClick={onOpenProfileStudio}>
            Profile 🎨
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/profile">
            World 🌍
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/worlds">
            Examples ✨
          </PhosphorButton>
          <PhosphorButton variant="ghost" onClick={onOpenTiers}>
            Tiers 🔒
          </PhosphorButton>
        </div>
        <div className="xp-embed max-h-[65vh] overflow-y-auto border border-white/10 rounded">
          <Suspense fallback={<div className="xp-loader"><div className="xp-loader__ring" /><p>Opening studio…</p></div>}>
            <CreatorStudio
              user={user}
              onActivated={onUserRefresh}
              onCreate={() => onOpenComposer()}
              onEditInComposer={id => onOpenComposer(id)}
              onProfileStudio={onOpenProfileStudio}
              onTiers={onOpenTiers}
              onDiscover={() => window.location.assign('/experience-preview/explore')}
            />
          </Suspense>
        </div>
      </OsWindow>
    </div>
  );
};