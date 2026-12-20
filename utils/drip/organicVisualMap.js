'use strict';

/** @typedef {'liquid_lava' | 'liquid_mercury' | 'liquid_glass' | 'ferrofluid' | 'bio_organic' | 'fractured_memories'} OrganicVisualId */

export const DRIP_ORGANIC_VISUAL_FAMILIES = [
  { id: 'liquid_lava', label: 'Liquid Lava', description: 'Merging warm metaballs — lava lamp motion.' },
  { id: 'liquid_mercury', label: 'Liquid Mercury', description: 'Flowing metallic organics with specular bands.' },
  { id: 'liquid_glass', label: 'Liquid Glass', description: 'Translucent refractive shards and caustic hints.' },
  { id: 'ferrofluid', label: 'Ferrofluid', description: 'Spiky magnetic liquid formations.' },
  { id: 'bio_organic', label: 'Bio Organic', description: 'Breathing, morphing tissue-like surfaces.' },
  { id: 'fractured_memories', label: 'Fractured Memories', description: 'Suspended media fragments in recall glass.' },
];

export const CATALOG_TO_ORGANIC_VISUAL = {
  memory_shards: 'fractured_memories',
  vertical_bleed: 'liquid_lava',
  signal_rings: 'liquid_mercury',
  circuit_lattice: 'ferrofluid',
  arc_burst: 'liquid_mercury',
  void_blobs: 'bio_organic',
  hex_weave: 'liquid_glass',
  drip_cascade: 'liquid_lava',
};

/** @param {string} familyId */
export function resolveOrganicVisual(familyId) {
  return CATALOG_TO_ORGANIC_VISUAL[familyId] || 'bio_organic';
}