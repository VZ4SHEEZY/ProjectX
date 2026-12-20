'use strict';

import { resolveOrganicVisual } from './organicVisualMap.js';
import { prngForContent } from './prng.js';

/**
 * Stable organic scene parameters derived from the same inputs as DripDescriptor.
 * @param {import('./types').DripDescriptor} descriptor
 */
export function deriveOrganicScene(descriptor) {
  const rng = prngForContent(descriptor.contentId, `organic-v1:${descriptor.familyId}`);
  const visualId = resolveOrganicVisual(descriptor.familyId);
  const blobCount = 4 + Math.floor(rng() * 5);
  const blobs = [];
  for (let i = 0; i < blobCount; i += 1) {
    blobs.push({
      x: 0.08 + rng() * 0.84,
      y: 0.08 + rng() * 0.84,
      r: 0.06 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
      speed: 0.35 + rng() * 0.9,
      wobble: 0.15 + rng() * 0.55,
    });
  }

  const fragmentCount = Math.min(descriptor.geometry.shards.length, 3 + Math.floor(rng() * 4));
  const mediaFragments = descriptor.geometry.shards.slice(0, fragmentCount).map((verts, i) => {
    const cx = verts.reduce((s, [x]) => s + x, 0) / verts.length / 100;
    const cy = verts.reduce((s, [, y]) => s + y, 0) / verts.length / 100;
    return {
      cx,
      cy,
      scale: 0.22 + rng() * 0.35,
      rotation: descriptor.motion.rotation + i * 17 + rng() * 40,
      opacity: 0.55 + (i % 3) * 0.12,
      u: 0.12 + rng() * 0.55,
      v: 0.12 + rng() * 0.55,
      uw: 0.18 + rng() * 0.35,
      vh: 0.18 + rng() * 0.35,
    };
  });

  return {
    version: 1,
    contentId: descriptor.contentId,
    visualId,
    catalogFamilyId: descriptor.familyId,
    blobs,
    mediaFragments,
    palette: descriptor.colors,
    motion: {
      breath: 0.85 + rng() * 0.45,
      spike: descriptor.motion.asymmetry,
      flow: descriptor.motion.bleedSpeed,
    },
  };
}