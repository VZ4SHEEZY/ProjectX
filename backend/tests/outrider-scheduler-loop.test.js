'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { startOutriderSchedulerLoop, stopOutriderSchedulerLoop } = require('../outrider/services/schedulerLoop');

test('scheduler loop refuses to start when disabled', () => {
  const result = startOutriderSchedulerLoop({
    OUTRIDER_ENABLED: 'true',
    OUTRIDER_RUNTIME_ENABLED: 'false',
    OUTRIDER_SCHEDULER_ENABLED: 'true',
  });
  assert.equal(result.started, false);
});

test('scheduler loop starts and stops cleanly when enabled', () => {
  stopOutriderSchedulerLoop();
  const result = startOutriderSchedulerLoop({
    OUTRIDER_ENABLED: 'true',
    OUTRIDER_RUNTIME_ENABLED: 'true',
    OUTRIDER_SCHEDULER_ENABLED: 'true',
    OUTRIDER_SCHEDULER_INTERVAL_MS: '60000',
    OUTRIDER_MODEL_PROVIDER: 'deterministic',
  });
  assert.equal(result.started, true);
  const again = startOutriderSchedulerLoop({
    OUTRIDER_ENABLED: 'true',
    OUTRIDER_RUNTIME_ENABLED: 'true',
    OUTRIDER_SCHEDULER_ENABLED: 'true',
  });
  assert.equal(again.reason, 'already_running');
  stopOutriderSchedulerLoop();
});