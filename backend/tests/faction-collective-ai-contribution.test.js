'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../models/User');
const FactionCollectiveObjective = require('../models/FactionCollectiveObjective');
const {
  recordAiAgentObjectiveContribution,
  listObjectivesForFaction,
} = require('../services/factionCollectiveObjectives');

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

test('recordAiAgentObjectiveContribution credits bridge user on collective objective', async () => {
  const bridge = await User.create({
    username: 'ai_faction_neon_wraith',
    email: 'ai@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
    faction: 'Neon Wraith',
  });
  await FactionCollectiveObjective.create({
    objectiveId: 'obj_neon_wraith_staging_primary',
    factionKey: 'neon_wraith',
    title: 'Test',
    targetPoints: 100,
    currentPoints: 0,
    status: 'active',
  });
  await recordAiAgentObjectiveContribution({
    factionKey: 'neon_wraith',
    outriderAgentId: 'faction-neon-wraith',
  });
  const objectives = await listObjectivesForFaction('neon_wraith');
  const active = objectives.find(o => o.status === 'active');
  assert.equal(active.currentPoints, 1);
  const row = active.contributors.find(c => String(c.userId) === String(bridge._id));
  assert.equal(row.source, 'ai');
  assert.equal(row.points, 1);
});