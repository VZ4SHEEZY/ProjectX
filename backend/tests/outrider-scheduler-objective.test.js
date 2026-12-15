'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const Faction = require('../models/Faction');
const FactionCollectiveObjective = require('../models/FactionCollectiveObjective');
const User = require('../models/User');
const { recordFactionContribution } = require('../services/outriderAgentPublisher');
const OutriderAgent = require('../models/OutriderAgent');

let mongo;
const prevEnv = process.env.NODE_ENV;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  process.env.NODE_ENV = 'staging';
});

test.after(async () => {
  process.env.NODE_ENV = prevEnv;
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

test('scheduler_tick contribution is deduped and credits collective objective', async () => {
  const faction = await Faction.create({ name: 'Neon Wraith', key: 'neon_wraith', color: '#9B59B6' });
  await FactionCollectiveObjective.create({
    objectiveId: 'obj_neon_wraith_staging_primary',
    factionKey: 'neon_wraith',
    title: 'Test',
    targetPoints: 100,
    currentPoints: 0,
    status: 'active',
  });
  await User.create({
    username: 'ai_faction_neon_wraith',
    email: 'ai@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
    faction: 'Neon Wraith',
  });
  const agent = await OutriderAgent.create({
    agentId: 'faction-neon-wraith',
    displayIdentity: { name: 'Synth Veil' },
    memoryNamespace: 'agent:faction-neon-wraith',
    agentType: 'faction',
    factionId: faction._id,
    status: 'active',
    currentSpaceId: 'hq',
  });
  const agentObj = agent.toObject();
  const ref = 'scheduler_tick:sched_test:faction-neon-wraith';
  await recordFactionContribution(agentObj, 'scheduler_tick', ref);
  await recordFactionContribution(agentObj, 'scheduler_tick', ref);
  const doc = await FactionCollectiveObjective.findOne({ factionKey: 'neon_wraith' });
  assert.equal(doc.currentPoints, 1);
});