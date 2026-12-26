import React, { lazy, Suspense, useState } from 'react';
import { OsWindow, PhosphorButton } from './retro';
import type { User } from '../../types';
import {
  VIEWER_STATE_OPTIONS,
  viewerActionLabel,
  type ProfileViewerState,
} from '../../utils/profileViewerState';
import {
  atmosphereFromThemeTokens,
  personalWorldAtmosphereClass,
} from '../../utils/personalWorldAtmosphere';
import type { ProfileThemeTokens } from '../../profileV2Themes';

const ProfileGrid = lazy(() => import('../ProfileGrid'));

interface Props {
  user: User;
  onOpenProfileStudio: () => void;
  onOpenProfileStudioModules?: () => void;
  onOpenCreatorStudio: () => void;
  onOpenAdmin?: () => void;
  onTip?: (id: string) => void;
}

const PwMarquee: React.FC<{ text: string }> = ({ text }) => (
  <div className="pw-marquee__track">
    <span className="mx-8">{text}</span>
    <span className="mx-8">{text}</span>
  </div>
);

export const ExperiencePersonalWorldView: React.FC<Props> = ({
  user,
  onOpenProfileStudio,
  onOpenProfileStudioModules,
  onOpenCreatorStudio,
  onOpenAdmin,
  onTip,
}) => {
  const [atmosphereClass, setAtmosphereClass] = useState('personal-world--expressive');
  const [viewerPreview, setViewerPreview] = useState<ProfileViewerState>('owner');

  return (
    <div
      className={`personal-world experience-v2 ${atmosphereClass}`}
      data-testid="experience-preview-personal-world"
    >
      <div className="pw-atmosphere" aria-hidden />
      <OsWindow title="Personal World" emoji="🌍">
        <div className="pw-toolbar" data-testid="personal-world-toolbar">
          <PhosphorButton variant="primary" onClick={onOpenProfileStudio}>
            Customize 🎨
          </PhosphorButton>
          {onOpenProfileStudioModules && (
            <PhosphorButton
              variant="ghost"
              className="md:hidden"
              data-testid="personal-world-layout-mobile"
              onClick={onOpenProfileStudioModules}
            >
              Layout 📐
            </PhosphorButton>
          )}
          <PhosphorButton variant="ghost" onClick={onOpenCreatorStudio}>
            Creator 📼
          </PhosphorButton>
          <PhosphorButton variant="ghost" href="/experience-preview/worlds">
            Examples 🪐
          </PhosphorButton>
          <label className="pw-toolbar__preview">
            <span className="sr-only">Audience preview</span>
            <span aria-hidden>View as</span>
            <select
              aria-label="Audience preview"
              value={viewerPreview}
              onChange={e => setViewerPreview(e.target.value as ProfileViewerState)}
              data-testid="viewer-preview-select"
            >
              {VIEWER_STATE_OPTIONS.map(opt => (
                <option key={opt.id} value={opt.id}>
                  {opt.emoji} {opt.label}
                </option>
              ))}
            </select>
          </label>
          <span className="text-[10px] text-[#39FF14]/80 ml-auto hidden md:inline">
            {viewerActionLabel(viewerPreview)}
          </span>
        </div>
        <div className="pw-marquee" aria-hidden>
          <PwMarquee
            text={`★ ${user.username.toUpperCase()}'S PERSONAL WORLD ★ ${viewerActionLabel(viewerPreview)} ★`}
          />
        </div>
        <div className="pw-content xp-embed">
          <Suspense fallback={<div className="xp-loader"><div className="xp-loader__ring" /><p>Loading your world…</p></div>}>
            <ProfileGrid
              user={user}
              onTip={onTip}
              onOpenAdmin={onOpenAdmin}
              onOpenProfileStudio={onOpenProfileStudio}
              presentation="personal-world"
              viewerPreview={viewerPreview}
              onLayoutThemeResolved={theme => {
                const atmosphere = atmosphereFromThemeTokens(theme as ProfileThemeTokens);
                setAtmosphereClass(personalWorldAtmosphereClass(atmosphere));
              }}
            />
          </Suspense>
        </div>
        <p className="xp-muted text-[10px] px-3 pb-4">
          Preview helps you imagine what guests, followers, and patrons see. Access rules and restricted media are always enforced on the server.
        </p>
      </OsWindow>
    </div>
  );
};