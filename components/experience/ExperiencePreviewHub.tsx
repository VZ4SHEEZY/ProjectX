import React from 'react';
import { Sparkles } from 'lucide-react';
import { ExperienceShell } from './ExperienceShell';

export const ExperiencePreviewHub: React.FC = () => (
  <ExperienceShell active="hub">
    <div className="xp-hub" data-testid="experience-preview-hub">
      <p className="xp-progress-chip">
        <Sparkles size={14} /> Experience overhaul · staging preview
      </p>
      <h1 className="xp-display text-3xl md:text-4xl mt-4 mb-2">A dystopian OS for social life</h1>
      <p className="xp-muted max-w-xl">
        Owner direction: 1984 Mac × Matrix × Blade Runner × dieselpunk — green phosphor brand, personal
        terminals, organic Drips. See docs/CYBERDOPE-CREATIVE-DIRECTION.md. Preview routes only until you
        sign off.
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
        Matrix-green signal, Macintosh clarity, industrial faction identity, cinematic depth — expressive
        and human (emoji welcome), not a generic SaaS dashboard.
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