'use strict';

import assert from 'node:assert/strict';
import test from 'node:test';
import { deriveDripDescriptor } from '../../utils/drip/deriveDripDescriptor.js';
import { deriveOrganicScene } from '../../utils/drip/deriveOrganicScene.js';

test('deriveOrganicScene is stable per content id and catalog style', () => {
  const descriptor = deriveDripDescriptor({
    contentId: 'content-stability-organic-1',
    mediaFingerprint: 'fp-abc',
    styleId: 'memory_shards',
  });
  const a = deriveOrganicScene(descriptor);
  const b = deriveOrganicScene(descriptor);
  assert.deepEqual(a, b);
  assert.equal(a.visualId, 'fractured_memories');
  assert.ok(a.blobs.length >= 4);
});

test('catalog family maps to distinct organic visuals', () => {
  const families = ['vertical_bleed', 'signal_rings', 'circuit_lattice', 'void_blobs'];
  const visuals = new Set(
    families.map(id => {
      const d = deriveDripDescriptor({ contentId: `c-${id}`, styleId: id });
      return deriveOrganicScene(d).visualId;
    }),
  );
  assert.equal(visuals.size, families.length);
});