export type OrganicVisualId =
  | 'liquid_lava'
  | 'liquid_mercury'
  | 'liquid_glass'
  | 'ferrofluid'
  | 'bio_organic'
  | 'fractured_memories';

export interface OrganicScene {
  version: number;
  contentId: string;
  visualId: OrganicVisualId;
  catalogFamilyId: string;
  blobs: Array<{
    x: number;
    y: number;
    r: number;
    phase: number;
    speed: number;
    wobble: number;
  }>;
  mediaFragments: Array<{
    cx: number;
    cy: number;
    scale: number;
    rotation: number;
    opacity: number;
    u: number;
    v: number;
    uw: number;
    vh: number;
  }>;
  palette: {
    primary: string;
    secondary: string;
    glow: string;
    background: string;
  };
  motion: {
    breath: number;
    spike: number;
    flow: number;
  };
}