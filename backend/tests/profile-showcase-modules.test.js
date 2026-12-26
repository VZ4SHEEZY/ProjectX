import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateModuleConfig } from '../services/profileValidation.js';

describe('profile showcase modules', () => {
  it('accepts featured_posts with placement and post ids', () => {
    const result = validateModuleConfig('featured_posts', {
      heading: 'Signals',
      placement: 'feature',
      postIds: ['507f1f77bcf86cd799439011', '507f191e810c19729de860ea'],
    });
    assert.equal(result.error, undefined);
    assert.equal(result.update.placement, 'feature');
    assert.equal(result.update.postIds.length, 2);
  });

  it('rejects invalid placement', () => {
    const result = validateModuleConfig('bio', { placement: 'wide' });
    assert.ok(result.error);
  });

  it('accepts collections_showcase defaults', () => {
    const result = validateModuleConfig('collections_showcase', { heading: 'Albums' });
    assert.equal(result.error, undefined);
    assert.equal(result.update.layout, 'grid');
    assert.equal(result.update.max, 4);
  });
});