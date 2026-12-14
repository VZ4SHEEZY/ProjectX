'use strict';

const OutriderRuntimeControl = require('../../models/OutriderRuntimeControl');

async function getRuntimeControl() {
  return OutriderRuntimeControl.findOneAndUpdate(
    { controlId: 'global' },
    { $setOnInsert: { controlId: 'global' } },
    { upsert: true, new: true },
  ).lean();
}

async function setEmergencyPaused(paused, updatedBy = null) {
  const doc = await OutriderRuntimeControl.findOneAndUpdate(
    { controlId: 'global' },
    { $set: { emergencyPaused: Boolean(paused), updatedBy } },
    { upsert: true, new: true },
  ).lean();
  return doc;
}

async function assertRuntimeAllowed() {
  const state = await getRuntimeControl();
  if (state.emergencyPaused) throw new Error('OUTRIDER_EMERGENCY_PAUSE');
  return state;
}

module.exports = { getRuntimeControl, setEmergencyPaused, assertRuntimeAllowed };