import React, { lazy, Suspense, useState } from 'react';
import { OsWindow, PhosphorButton, PhosphorSegment } from './retro';
import type { User } from '../../types';
import {
  VIEWER_STATE_OPTIONS,
  previewModulesForViewer,
  viewerActionLabel,
  type ProfileShellTheme,
  type ProfileViewerState,
} from '../../utils/profileViewerState';

const ProfileGrid = lazy(() => import('../ProfileGrid'));

interface Props {
  user: User;
  onOpenProfileStudio: () => void;
  onOpenCreatorStudio: () => void;
  onOpenAdmin?: () => void;
  onTip?: (id: string) => void;
}

export const ExperiencePersonalWorldView: React.FC<Props> = ({
  user,
  onOpenProfileStudio,
  onOpenCreatorStudio,
  onOpenAdmin,
  onTip,
}) => {
  const [shellTheme, setShellTheme] = useState<ProfileShellTheme>('myspace');
  const [viewerPreview, setViewerPreview] = useState<ProfileViewerState>('owner');

  const shellClass = shellTheme === 'terminal' ? 'personal-world--terminal' : 'personal-world--myspace';

  return (
    <div
      className={`personal-world experience-v2 ${shellClass}`}
      data-testid="experience-preview-personal-world"
    >
      <div className="pw-atmosphere" aria-hidden />
      <OsWindow title="Personal World" emoji="🌍">
        <div className="pw-toolbar" data-testid="personal-world-toolbar">
          <PhosphorSegment<ProfileShellTheme>
            aria-label="Profile shell theme"
            options={[
              { value: 'myspace', label: 'MySpace', emoji: '🎸' },
              { value: 'terminal', label: 'Terminal', emoji: '🖥️' },
            ]}
            value={shellTheme}
            onChange={setShellTheme}
          />
          <label className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-gray-400">
            Preview as
            <select
              aria-label="Viewer preview"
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
          <span className="text-[10px] text-[#39FF14]/80 ml-auto hidden sm:inline">
            {viewerActionLabel(viewerPreview)}
          </span>
          <PhosphorButton variant="primary" onClick={onOpenProfileStudio}>
            Profile Studio 🎨
          </PhosphorButton>
          <PhosphorButton variant="ghost" onClick={onOpenCreatorStudio}>
            Creator Studio 📼
          </PhosphorButton>
        </div>
        <div className="pw-marquee" aria-hidden>
          <motion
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
              shellTheme={shellTheme}
              viewerPreview={viewerPreview}
            />
          </Suspense>
        </div>
        <p className="xp-muted text-[10px] px-3 pb-4">
          Terminal is an optional theme. Custom HTML/scripts are not permitted — tokens and modules only (server-sanitized).
        </p>
      </OsWindow>
    </div>
  );
};

const motion: React.FC<{ text: string }> = ({ text }) => (
  <div className="pw-marquee__track">
    <span className="mx-8">{text}</span>
    <span className="mx-8">{text}</span>
  </div>
);