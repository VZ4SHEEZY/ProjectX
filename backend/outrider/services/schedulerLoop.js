'use strict';

const { outriderConfig } = require('../config');
const { runSchedulerTick } = require('./outriderScheduler');
const observability = require('../observability');

let intervalRef = null;
let ticking = false;

function startOutriderSchedulerLoop(env = process.env) {
  const config = outriderConfig(env);
  if (!config.enabled || !config.runtimeEnabled || !config.schedulerEnabled) {
    return { started: false, reason: 'scheduler_disabled' };
  }
  if (intervalRef) return { started: true, reason: 'already_running' };

  intervalRef = setInterval(async () => {
    if (ticking) return;
    ticking = true;
    try {
      const result = await runSchedulerTick(config);
      if (result.ok) observability.write('info', 'outrider_scheduler_tick', { runId: result.runId, agents: result.agentIds?.length || 0 });
    } catch (error) {
      observability.recordError('outrider_scheduler_tick_error', error);
    } finally {
      ticking = false;
    }
  }, config.schedulerIntervalMs);

  if (typeof intervalRef.unref === 'function') intervalRef.unref();
  return { started: true, intervalMs: config.schedulerIntervalMs };
}

function stopOutriderSchedulerLoop() {
  if (intervalRef) clearInterval(intervalRef);
  intervalRef = null;
  ticking = false;
}

module.exports = { startOutriderSchedulerLoop, stopOutriderSchedulerLoop };