'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const express = require('express');
const Faction = require('../models/Faction');
const User = require('../models/User');
const repository = require('../outrider/persistence/repository');
const { syncBridgeUser } = require('../services/outriderBridgeProfiles');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('faction detail exposes linked founding leader profile', async () => {
  const faction = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith', status: 'active', founding: true, color: '#39FF14' });
  await repository.upsertAgent({
    agentId: 'faction-neon-wraith',
    displayIdentity: { name: 'Synth Veil', description: 'Founding Wraith of Neon Wraith.' },
    agentType: 'faction',
    factionId: faction._id,
    goals: [],
    personalityConfig: {},
    voiceConfig: {},
    creativeConfig: {},
    currentSpaceId: 'faction-neon-wraith-hq',
    runtime: { provider: 'deterministic', model: 'test', version: '1' },
    memoryNamespace: 'outrider:agent:faction-neon-wraith',
    worldState: {},
    status: 'active',
    version: 2,
  });
  await syncBridgeUser(await repository.findAgent('faction-neon-wraith'));
  const app = express();
  app.use('/api/factions', require('../routes/factions'));
  const res = await request(app).get('/api/factions/neon_wraith');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.foundingLeader.displayName, 'Synth Veil');
  assert.equal(res.body.data.foundingLeader.outriderAgentId, 'faction-neon-wraith');
  assert.ok(res.body.data.foundingLeader.isAiActor);
});