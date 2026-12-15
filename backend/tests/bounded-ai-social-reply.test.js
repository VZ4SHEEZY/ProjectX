'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { boundedAiSocialEnabled } = require('../services/boundedAiSocialReply');

test('bounded AI social is staging-gated by default', () => {
  const prev = { env: process.env.NODE_ENV, flag: process.env.CYBERDOPE_BOUNDED_AI_SOCIAL };
  try {
    process.env.NODE_ENV = 'test';
    delete process.env.CYBERDOPE_BOUNDED_AI_SOCIAL;
    assert.equal(boundedAiSocialEnabled(), false);
    process.env.NODE_ENV = 'staging';
    assert.equal(boundedAiSocialEnabled(), true);
    process.env.CYBERDOPE_BOUNDED_AI_SOCIAL = 'false';
    assert.equal(boundedAiSocialEnabled(), false);
  } finally {
    process.env.NODE_ENV = prev.env;
    if (prev.flag === undefined) delete process.env.CYBERDOPE_BOUNDED_AI_SOCIAL;
    else process.env.CYBERDOPE_BOUNDED_AI_SOCIAL = prev.flag;
  }
});