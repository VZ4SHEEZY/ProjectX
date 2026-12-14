'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { setEmergencyPaused } = require('../outrider/services/runtimeControl');
const { InferenceQueue, resetInferenceQueueForTests } = require('../outrider/runtime/inferenceQueue');
const { createModelAdapter, DeterministicModelAdapter } = require('../outrider/runtime/modelAdapter');
const { outriderConfig } = require('../outrider/config');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  resetInferenceQueueForTests();
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
  resetInferenceQueueForTests();
});

test('inference queue enforces concurrency ceiling', async () => {
  const q = new InferenceQueue({ concurrency: 1, maxPerMinute: 100 });
  let active = 0;
  let maxActive = 0;
  const task = () => new Promise(resolve => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    setTimeout(() => { active -= 1; resolve('ok'); }, 20);
  });
  await Promise.all([q.enqueue(task), q.enqueue(task)]);
  assert.equal(maxActive, 1);
});

test('emergency pause blocks agent runtime', async () => {
  await setEmergencyPaused(true);
  const { assertRuntimeAllowed } = require('../outrider/services/runtimeControl');
  await assert.rejects(assertRuntimeAllowed(), /OUTRIDER_EMERGENCY_PAUSE/);
  await setEmergencyPaused(false);
  await assertRuntimeAllowed();
});

test('createModelAdapter wraps deterministic provider in queue', async () => {
  const adapter = createModelAdapter(outriderConfig({ OUTRIDER_MODEL_PROVIDER: 'deterministic' }));
  const decision = await adapter.decide({
    agent: { displayIdentity: { name: 'Test' }, agentId: 'a1', memoryNamespace: 'ns' },
    events: [],
    memory: [],
  });
  assert.equal(decision.action, 'noop');
  assert.equal(adapter.identity.provider, 'deterministic');
});