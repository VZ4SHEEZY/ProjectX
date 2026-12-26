import React, { lazy, Suspense } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import type { User } from '../../types';
import { CreatorPublishJourney } from './CreatorPublishJourney';
import type { ComposerStep } from '../postComposer/publishWizard';

const CreatorStudio = lazy(() => import('../CreatorStudio'));

interface Props {
  user: User;
  onUserRefresh: () => Promise<void>;
  onOpenComposer: (editPostId?: string, step?: ComposerStep) => void;
  onOpenProfileStudio: () => void;
  onOpenTiers: () => void;
  composerStep?: ComposerStep;
  onJourneyStep?: (step: ComposerStep) => void;
}

export const ExperienceCreatorStudioView: React.FC<Props> = ({
  user,
  onUserRefresh,
  onOpenComposer,
  onOpenProfileStudio,
  onOpenTiers,
  composerStep = 'upload',
  onJourneyStep,
}) => {
  return (
    <div className="experience-v2" data-testid="experience-preview-creator-studio">
      <OsWindow title="Creator Studio" emoji="📼">
        <CreatorPublishJourney
          activeStep={composerStep}
          onStepClick={id => {
            const step = id as ComposerStep;
            onJourneyStep?.(step);
            onOpenComposer(undefined, step);
          }}
          onOpenComposer={() => onOpenComposer(undefined, 'upload')}
        />
        <p className="text-xs text-gray-400 mb-3 mt-3">
          <strong className="text-[#39FF14]">New post</strong> opens the composer · tap any journey step to jump · <strong>Composer</strong> on a library row reopens that post.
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