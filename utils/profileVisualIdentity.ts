import {
  type FactionVisualIdentity,
  getFactionVisualIdentity,
} from '../profileV2Themes';

export type VisualIdentityOverride = Partial<
  Pick<FactionVisualIdentity, 'motif' | 'surface' | 'silhouette' | 'rhythm'>
>;

const MOTIFS = new Set([
  'grid',
  'stripes',
  'circuit',
  'stars',
  'noise',
  'rings',
  'weave',
  'rays',
  'dots',
  'shards',
]);
const SURFACES = new Set(['glass', 'metal', 'paper', 'void']);
const SILHOUETTES = new Set(['square', 'cut', 'soft', 'ornate']);
const RHYTHMS = new Set(['tight', 'balanced', 'cinematic']);

export function sanitizeVisualIdentityOverride(
  input: unknown,
): VisualIdentityOverride | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const raw = input as Record<string, unknown>;
  const out: VisualIdentityOverride = {};
  if (typeof raw.motif === 'string' && MOTIFS.has(raw.motif)) out.motif = raw.motif as FactionVisualIdentity['motif'];
  if (typeof raw.surface === 'string' && SURFACES.has(raw.surface))
    out.surface = raw.surface as FactionVisualIdentity['surface'];
  if (typeof raw.silhouette === 'string' && SILHOUETTES.has(raw.silhouette))
    out.silhouette = raw.silhouette as FactionVisualIdentity['silhouette'];
  if (typeof raw.rhythm === 'string' && RHYTHMS.has(raw.rhythm))
    out.rhythm = raw.rhythm as FactionVisualIdentity['rhythm'];
  return Object.keys(out).length ? out : null;
}

export function resolveVisualIdentity(
  faction: string | undefined,
  override?: VisualIdentityOverride | null,
): FactionVisualIdentity {
  const base = getFactionVisualIdentity(faction);
  if (!override) return base;
  return { ...base, ...override };
}

export function profileVisualClassFrom(
  faction: string | undefined,
  override?: VisualIdentityOverride | null,
): string {
  const visual = resolveVisualIdentity(faction, override);
  return `profile-motif-${visual.motif} profile-surface-${visual.surface} profile-shape-${visual.silhouette} profile-rhythm-${visual.rhythm}`;
}