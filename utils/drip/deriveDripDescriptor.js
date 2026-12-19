'use strict';

import { DRIP_EFFECT_FAMILIES } from './styleCatalog.js';
import { prngForContent } from './prng.js';

const PALETTE = ['#39FF14', '#00FFFF', '#FF00FF', '#a78bfa', '#fbbf24', '#22d3ee'];

function pickHue(rng, mediaFingerprint) {
  const base = Math.floor(rng() * 360);
  const bias = mediaFingerprint ? (mediaFingerprint % 360) : 0;
  return (base * 0.65 + bias * 0.35) % 360;
}

function hsl(h, s, l, a = 1) {
  return `hsla(${h}, ${s}%, ${l}%, ${a})`;
}

/**
 * @param {{ contentId: string; mediaFingerprint?: string; styleId?: string | null; factionKey?: string | null }} input
 * @returns {import('./types').DripDescriptor}
 */
export function deriveDripDescriptor(input) {
  const { contentId, mediaFingerprint = '', styleId = null, factionKey = null } = input;
  const catalogId = styleId && DRIP_EFFECT_FAMILIES.some(f => f.id === styleId) ? styleId : null;
  const rng = prngForContent(contentId, `drip-v1:${catalogId || 'auto'}`);
  const family = catalogId
    ? DRIP_EFFECT_FAMILIES.find(f => f.id === catalogId)
    : DRIP_EFFECT_FAMILIES[Math.floor(rng() * DRIP_EFFECT_FAMILIES.length)];
  const resolvedFamily = family || DRIP_EFFECT_FAMILIES[0];

  const primaryHue = pickHue(rng, hashFold(mediaFingerprint || contentId));
  const accentHue = (primaryHue + 40 + Math.floor(rng() * 80)) % 360;
  const accentHex = PALETTE[Math.floor(rng() * PALETTE.length)];

  const shardCount = 3 + Math.floor(rng() * 7);
  const dripCount = 4 + Math.floor(rng() * 6);
  const ringCount = 2 + Math.floor(rng() * 4);
  const rotation = Math.floor(rng() * 360);
  const asymmetry = 0.2 + rng() * 0.6;
  const bleedSpeed = 0.85 + rng() * 0.5;

  const shards = [];
  for (let i = 0; i < shardCount; i += 1) {
    const cx = 10 + rng() * 80;
    const cy = 10 + rng() * 80;
    const pts = 3 + Math.floor(rng() * 4);
    const vertices = [];
    for (let p = 0; p < pts; p += 1) {
      const ang = (p / pts) * Math.PI * 2 + rng() * 0.8;
      const rad = 6 + rng() * 18;
      vertices.push([cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad]);
    }
    shards.push(vertices);
  }

  const drips = [];
  for (let i = 0; i < dripCount; i += 1) {
    drips.push({
      x: 8 + rng() * 84,
      w: 2 + rng() * 6,
      h: 20 + rng() * 55,
      delay: rng() * 1.2,
    });
  }

  return {
    version: 1,
    contentId,
    familyId: resolvedFamily.id,
    seedLabel: `${contentId.slice(-8)}`,
    colors: {
      primary: hsl(primaryHue, 72, 52),
      secondary: hsl(accentHue, 68, 45),
      glow: accentHex,
      background: hsl(primaryHue, 18, 4, 0.95),
    },
    motion: {
      rotation,
      asymmetry,
      bleedSpeed,
    },
    geometry: {
      shards,
      drips,
      ringCount,
      latticeStep: 12 + Math.floor(rng() * 8),
    },
    meta: {
      factionKey: factionKey || null,
      styleSource: catalogId ? 'catalog' : 'automatic',
    },
  };
}

function hashFold(str) {
  let n = 0;
  for (let i = 0; i < str.length; i += 1) n = (n + str.charCodeAt(i) * (i + 1)) % 9973;
  return n;
}