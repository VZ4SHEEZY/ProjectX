'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { outriderConfig } = require('../outrider/config');

test('staging leader allowlist parses from env', () => {
  const cfg = outriderConfig({
    OUTRIDER_ENABLED: 'true',
    OUTRIDER_STAGING_LEADER_ALLOWLIST: 'faction-neon-wraith, faction-iron-veil',
  });
  assert.deepEqual(cfg.stagingLeaderAllowlist, ['faction-neon-wraith', 'faction-iron-veil']);
});