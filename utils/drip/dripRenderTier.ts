export type DripRenderTier = 'svg' | 'canvas' | 'canvas-hq';

export interface DripRenderCapabilities {
  tier: DripRenderTier;
  maxDpr: number;
  targetFps: number;
  reason: string;
}

let cached: DripRenderCapabilities | null = null;

export function getDripRenderCapabilities(forceRefresh = false): DripRenderCapabilities {
  if (cached && !forceRefresh) return cached;

  if (typeof window === 'undefined') {
    cached = { tier: 'svg', maxDpr: 1, targetFps: 30, reason: 'ssr' };
    return cached;
  }

  const reduced =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    cached = { tier: 'svg', maxDpr: 1, targetFps: 0, reason: 'reduced-motion' };
    return cached;
  }

  const saveData = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);

  if (saveData || cores <= 4 || mem <= 2) {
    cached = {
      tier: 'canvas',
      maxDpr: isMobile ? 1 : 1.25,
      targetFps: 45,
      reason: 'constrained-device',
    };
    return cached;
  }

  if (isMobile && mem <= 4) {
    cached = { tier: 'canvas', maxDpr: 1.25, targetFps: 60, reason: 'mobile-balanced' };
    return cached;
  }

  cached = { tier: 'canvas-hq', maxDpr: Math.min(window.devicePixelRatio || 1, 2), targetFps: 60, reason: 'high' };
  return cached;
}