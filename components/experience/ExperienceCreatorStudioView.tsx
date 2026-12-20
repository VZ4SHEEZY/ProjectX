import React, { lazy, Suspense, useState } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import { CreatorPublishJourney } from './CreatorPublishJourney';
import type { User } from '../../types';

const CreatorStudio = lazy(() => import('../CreatorStudio'));

interface Props {
  user: User;
  onUserRefresh: () => Promise<void>;
  onOpenComposer: () => void;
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
  const [journeyStep, setJourneyStep] = useState<'upload' | 'edit' | 'drip' | 'classify' | 'audience' | 'preview' | 'publish'>('upload');

  return (
    <div className="experience-v2" data-testid="experience-preview-creator-studio">
      <OsWindow title="Creator Studio" emoji="📼">
        <CreatorPublishJourney
          activeStep={journeyStep}
          onStepClick={id => setJourneyStep(id)}
          onOpenComposer={onOpenComposer}
        />
        <div className="flex flex-wrap gap-2 mb-3">
          <PhosphorButton variant="primary" onClick={onOpenComposer}>
            New post 📤
          </PhosphorButton>
          <PhosphorButton variant="ghost" onClick={onOpenProfileStudio}>
            Profile modules 🎨
          </PhosphorButton>
          <PhosphorButton variant="ghost" onClick={onOpenTiers}>
            Membership drafts 🔒
          </PhosphorButton>
        </div>
        <div className="xp-embed max-h-[65vh] overflow-y-auto border border-white/10 rounded">
          <Suspense fallback={<div className="xp-loader"><div className="xp-loader__ring" /><p>Opening studio…</p></div>}>
            <CreatorStudio
              user={user}
              onActivated={onUserRefresh}
              onCreate={onOpenComposer}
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