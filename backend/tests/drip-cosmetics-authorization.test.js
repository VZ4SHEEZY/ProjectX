'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  authorizeDripStyleId,
  authorizeDripCosmetics,
  validateDripCosmeticsShape,
} = require('../services/dripCosmeticsValidation');

describe('drip cosmetics authorization', () => {
  it('allows core styles without progression', async () => {
    const prev = process.env.USER_FACING_PROGRESSION_ENABLED;
    process.env.USER_FACING_PROGRESSION_ENABLED = 'false';
    assert.equal(await authorizeDripStyleId('user-1', 'memory_shards'), 'memory_shards');
    assert.equal(await authorizeDripStyleId('user-1', 'not_a_style'), null);
    process.env.USER_FACING_PROGRESSION_ENABLED = prev;
  });

  it('blocks progression styles when progression disabled', async () => {
    const prev = process.env.USER_FACING_PROGRESSION_ENABLED;
    process.env.USER_FACING_PROGRESSION_ENABLED = 'false';
    assert.equal(await authorizeDripStyleId('user-1', 'circuit_lattice'), null);
    process.env.USER_FACING_PROGRESSION_ENABLED = prev;
  });

  it('validates dripCosmetics shape', () => {
    assert.ok(validateDripCosmeticsShape({ defaultDripStyleId: 'signal_rings' }).update);
    assert.ok(validateDripCosmeticsShape({ defaultDripStyleId: 'bad' }).error);
  });

  it('sanitizes unauthorized default preset', async () => {
    const prev = process.env.USER_FACING_PROGRESSION_ENABLED;
    process.env.USER_FACING_PROGRESSION_ENABLED = 'false';
    const out = await authorizeDripCosmetics('user-1', { defaultDripStyleId: 'hex_weave' });
    assert.equal(out.defaultDripStyleId, null);
    process.env.USER_FACING_PROGRESSION_ENABLED = prev;
  });
});