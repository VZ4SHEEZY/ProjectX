import React from 'react';
import { Bell, Clapperboard, Compass, Home, Mail, Plus, Settings, User } from 'lucide-react';
import { markExperienceReturnPath } from '../../utils/experienceReturnPath';
import { MatrixLogo, PhosphorButton, SystemStatusBar } from './retro';

export type ExperiencePage = 'hub' | 'discover' | 'explore' | 'profile';
export type ExperienceShellActive = ExperiencePage | 'creator';

const NAV: { page: ExperiencePage; href: string; label: string; icon: React.ElementType }[] = [
  { page: 'discover', href: '/experience-preview/discover', label: 'Feed', icon: Home },
  { page: 'explore', href: '/experience-preview/explore', label: 'Explore', icon: Compass },
  { page: 'profile', href: '/experience-preview/profile', label: 'World', icon: User },
];

interface ExperienceShellProps {
  active: ExperienceShellActive;
  children: React.ReactNode;
  unreadNotifications?: number;
  onOpenNotifications?: () => void;
  onOpenSettings?: () => void;
  onCreate?: () => void;
}

const markClassicNav = () => markExperienceReturnPath();

export const ExperienceShell: React.FC<ExperienceShellProps> = ({
  active,
  children,
  unreadNotifications = 0,
  onOpenNotifications,
  onOpenSettings,
  onCreate,
}) => (
  <div className="experience-v2" data-testid="experience-preview-shell">
    <SystemStatusBar mood="phosphor online" />
    <header className="xp-header">
      <MatrixLogo />
      <nav className="xp-nav" aria-label="Main">
        {NAV.map(({ page, href, label }) => (
          <a key={page} href={href} aria-current={active === page ? 'page' : undefined}>
            {label}
          </a>
        ))}
        <a href="/messages" className="xp-nav-aux" onClick={markClassicNav}>
          Messages ✉️
        </a>
        <a href="/factions" className="xp-nav-aux" onClick={markClassicNav}>
          Factions
        </a>
        <a href="/outrider" className="xp-nav-aux" onClick={markClassicNav}>
          Outrider
        </a>
        <a href="/experience-preview/creator" className="xp-nav-aux">
          Creator
        </a>
      </nav>
      <div className="xp-header-actions">
        {onOpenNotifications && (
          <button
            type="button"
            className="xp-notify-btn"
            data-testid="experience-preview-notifications"
            title="Notifications"
            aria-label="Notifications"
            onClick={onOpenNotifications}
          >
            <Bell size={18} strokeWidth={1.75} />
            {unreadNotifications > 0 && (
              <span className="xp-notify-badge">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>
            )}
          </button>
        )}
        {onOpenSettings && (
          <button
            type="button"
            className="xp-notify-btn"
            data-testid="experience-preview-settings"
            title="Settings"
            aria-label="Settings"
            onClick={onOpenSettings}
          >
            <Settings size={18} strokeWidth={1.75} />
          </button>
        )}
        {onCreate ? (
          <PhosphorButton variant="tactile" className="xp-create-btn" aria-label="Create post" onClick={onCreate}>
            <Plus size={18} strokeWidth={2.5} />
            <span className="hidden sm:inline">Create</span>
          </PhosphorButton>
        ) : (
          <PhosphorButton variant="tactile" href="/feed" className="xp-create-btn" aria-label="Create post">
            <Plus size={18} strokeWidth={2.5} />
            <span className="hidden sm:inline">Create</span>
          </PhosphorButton>
        )}
        <a href="/feed" className="xp-classic-link">
          Classic
        </a>
      </div>
    </header>
    <main className="xp-main xp-main--padded">
      <div key={active} className="xp-page-stage">
        {children}
      </div>
    </main>
    <nav className="xp-mobile-bar" aria-label="Mobile main">
      {NAV.map(({ page, href, label, icon: Icon }) => (
        <a key={page} href={href} aria-current={active === page ? 'page' : undefined}>
          <Icon size={22} strokeWidth={1.75} />
          <span>{label}</span>
        </a>
      ))}
      <a href="/messages" onClick={markClassicNav}>
        <Mail size={22} strokeWidth={1.75} />
        <span>Inbox</span>
      </a>
      <a
        href="/experience-preview/creator"
        aria-current={active === 'creator' ? 'page' : undefined}
      >
        <Clapperboard size={22} strokeWidth={1.75} />
        <span>Creator</span>
      </a>
    </nav>
  </div>
);