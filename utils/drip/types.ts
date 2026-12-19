export type DripFamilyId =
  | 'memory_shards'
  | 'vertical_bleed'
  | 'signal_rings'
  | 'circuit_lattice'
  | 'arc_burst'
  | 'void_blobs'
  | 'hex_weave'
  | 'drip_cascade';

export interface DripDescriptor {
  version: number;
  contentId: string;
  familyId: DripFamilyId | string;
  seedLabel: string;
  colors: {
    primary: string;
    secondary: string;
    glow: string;
    background: string;
  };
  motion: {
    rotation: number;
    asymmetry: number;
    bleedSpeed: number;
  };
  geometry: {
    shards: number[][][];
    drips: Array<{ x: number; w: number; h: number; delay: number }>;
    ringCount: number;
    latticeStep: number;
  };
  meta: {
    factionKey: string | null;
    styleSource: 'automatic' | 'catalog' | 'creator_preset' | 'post_override';
  };
}