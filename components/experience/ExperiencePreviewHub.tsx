import React from 'react';
import { Sparkles } from 'lucide-react';
import { ExperienceShell } from './ExperienceShell';

export const ExperiencePreviewHub: React.FC = () => (
  <ExperienceShell active="hub">
    <div className="xp-hub" data-testid="experience-preview-hub">
      <p className="xp-progress-chip">
        <Sparkles size={14} /> Experience overhaul · staging preview
      </p>
      <h1 className="xp-display text-3xl md:text-4xl mt-4 mb-2">A social network from the future</h1>
      <p className="xp-muted max-w-xl">
        Owner review build: cinematic atmosphere, clearer journey (Discover → Connect → Participate →
        Progress → Customize → Belong), and premium typography — without replacing production routes until
        you sign off.
      </p>

      <ButtonRow />
    </div>
  </ExperienceShell>
);

const ButtonRow = () => (
  <>
    <div className="xp-card mt-8">
      <h2>Creative direction</h2>
      <p className="xp-muted">
        Blade Runner–inspired depth: fog, warm gold signal accents, cool horizon light, organic Drips, and
        faction color as accent — not full-screen neon grids or boxy dashboards.
      </p>
    </div>
    <div className="xp-card">
      <h2>Prototype surfaces</h2>
      <p className="xp-muted">Live data, new chrome only on these routes.</p>
      <div className="xp-cta-row">
        <a className="xp-btn xp-btn-primary" href="/experience-preview/discover">
          Discover feed
        </a>
        <a className="xp-btn xp-btn-ghost" href="/experience-preview/explore">
          Explore & Drips
        </a>
        <a className="xp-btn xp-btn-ghost" href="/experience-preview/profile">
          Profile & rewards
        </a>
      </div>
    </div>
    <div className="xp-card">
      <h2>Compare</h2>
      <p className="xp-muted">Before shots: docs/screenshots/experience-overhaul/before/</p>
      <a className="xp-btn xp-btn-ghost mt-3" href="/feed">
        Open classic Discover
      </a>
    </div>
  </>
);