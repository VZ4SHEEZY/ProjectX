import React from 'react';
import { Clapperboard, Compass, Home, Mail, Plus, User } from 'lucide-react';
import { MatrixLogo, PhosphorButton, SystemStatusBar } from './retro';

export type ExperiencePage = 'hub' | 'discover' | 'explore' | 'profile';

const NAV: { page: ExperiencePage; href: string; label: string; icon: React.ElementType }[] = [
  { page: 'discover', href: '/experience-preview/discover', label: 'Discover', icon: Home },
  { page: 'explore', href: '/experience-preview/explore', label: 'Explore', icon: Compass },
  { page: 'profile', href: '/experience-preview/profile', label: 'World', icon: User },
];

interface ExperienceShellProps {
  active: ExperiencePage;
  children: React.ReactNode;
}

export const ExperienceShell: React.FC<ExperienceShellProps> = ({ active, children }) => (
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
        <a href="/messages" className="xp-nav-aux">
          Messages ✉️
        </a>
        <a href="/factions" className="xp-nav-aux">
          Factions
        </a>
        <a href="/outrider" className="xp-nav-aux">
          Outrider
        </a>
        <a href="/experience-preview/creator" className="xp-nav-aux">
          Creator
        </a>
      </nav>
      <div className="xp-header-actions">
        <PhosphorButton variant="tactile" href="/feed" className="xp-create-btn" aria-label="Create post">
          <Plus size={18} strokeWidth={2.5} />
          <span className="hidden sm:inline">Create</span>
        </PhosphorButton>
        <a href="/feed" className="xp-classic-link">
          Classic
        </a>
      </div>
    </header>
    <main className="xp-main xp-main--padded">{children}</main>
    <nav className="xp-mobile-bar" aria-label="Mobile main">
      {NAV.map(({ page, href, label, icon: Icon }) => (
        <a key={page} href={href} aria-current={active === page ? 'page' : undefined}>
          <Icon size={22} strokeWidth={1.75} />
          <span>{label}</span>
        </a>
      ))}
      <a href="/messages">
        <Mail size={22} strokeWidth={1.75} />
        <span>Inbox</span>
      </a>
      <a href="/experience-preview/creator">
        <Clapperboard size={22} strokeWidth={1.75} />
        <span>Creator</span>
      </a>
    </nav>
  </div>
);