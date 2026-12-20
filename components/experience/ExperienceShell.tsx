import React from 'react';
import { Compass, Home, Sparkles, User } from 'lucide-react';

export type ExperiencePage = 'hub' | 'discover' | 'explore' | 'profile';

const NAV: { page: ExperiencePage; href: string; label: string; icon: React.ElementType }[] = [
  { page: 'discover', href: '/experience-preview/discover', label: 'Discover', icon: Home },
  { page: 'explore', href: '/experience-preview/explore', label: 'Explore', icon: Compass },
  { page: 'profile', href: '/experience-preview/profile', label: 'You', icon: User },
];

interface ExperienceShellProps {
  active: ExperiencePage;
  children: React.ReactNode;
}

export const ExperienceShell: React.FC<ExperienceShellProps> = ({ active, children }) => (
  <div className="experience-v2" data-testid="experience-preview-shell">
    <header className="xp-header">
      <a href="/experience-preview" className="xp-logo" data-testid="experience-preview-logo">
        Cyber<span>Dope</span>
      </a>
      <div className="xp-journey" aria-hidden>
        <span>Discover</span>
        <span>→</span>
        <span>Participate</span>
        <span>→</span>
        <span>Belong</span>
      </div>
      <nav className="xp-nav hidden md:flex" aria-label="Experience preview">
        {NAV.map(({ page, href, label }) => (
          <a key={page} href={href} aria-current={active === page ? 'page' : undefined}>
            {label}
          </a>
        ))}
        <a href="/factions" className="xp-nav-item" style={{ padding: '0.5rem 0.85rem' }}>
          Factions
        </a>
        <a href="/outrider" className="xp-nav-item" style={{ padding: '0.5rem 0.85rem' }}>
          Outrider
        </a>
      </nav>
      <a href="/feed" className="xp-classic-link hidden sm:inline">
        Classic UI
      </a>
    </header>
    <main className="xp-main">{children}</main>
    <nav className="xp-mobile-bar md:hidden" aria-label="Experience preview mobile">
      {NAV.map(({ page, href, label, icon: Icon }) => (
        <a key={page} href={href} aria-current={active === page ? 'page' : undefined}>
          <Icon size={20} strokeWidth={1.75} />
          {label}
        </a>
      ))}
    </nav>
  </div>
);