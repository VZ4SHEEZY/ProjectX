'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const { deriveDripDescriptor } = require('../../utils/drip/deriveDripDescriptor.js');

describe('deriveDripDescriptor', () => {
  it('is stable for the same content id', () => {
    const a = deriveDripDescriptor({ contentId: '507f1f77bcf86cd799439011', mediaFingerprint: 'thumb-a' });
    const b = deriveDripDescriptor({ contentId: '507f1f77bcf86cd799439011', mediaFingerprint: 'thumb-a' });
    assert.deepEqual(a, b);
  });

  it('differs across content ids', () => {
    const a = deriveDripDescriptor({ contentId: 'post-a', mediaFingerprint: 'x' });
    const b = deriveDripDescriptor({ contentId: 'post-b', mediaFingerprint: 'x' });
    const identical =
      a.familyId === b.familyId
      && a.colors.primary === b.colors.primary
      && JSON.stringify(a.geometry) === JSON.stringify(b.geometry);
    assert.ok(!identical);
  });

  it('respects explicit catalog style id', () => {
    const d = deriveDripDescriptor({
      contentId: 'post-c',
      styleId: 'signal_rings',
    });
    assert.equal(d.familyId, 'signal_rings');
    assert.equal(d.meta.styleSource, 'catalog');
  });
});