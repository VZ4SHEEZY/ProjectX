'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Faction = require('../models/Faction');
const repository = require('../outrider/persistence/repository');
const { syncBridgeUser, bridgeUsername } = require('../services/outriderBridgeProfiles');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('syncBridgeUser creates and refreshes Outrider-linked CyberDope profile', async () => {
  const faction = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith', status: 'active', color: '#ff00ff' });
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
  const agent = await repository.findAgent('faction-neon-wraith');
  const user = await syncBridgeUser(agent);
  assert.equal(user.username, bridgeUsername('faction-neon-wraith'));
  assert.equal(user.isAiActor, true);
  assert.equal(user.outriderAgentId, 'faction-neon-wraith');
  assert.equal(user.aiEntityRole, 'founding_leader');
  await repository.updateAgent('faction-neon-wraith', {
    displayIdentity: { name: 'Synth Veil', description: 'Updated canon bio for Neon Wraith.' },
  });
  const refreshed = await syncBridgeUser(await repository.findAgent('faction-neon-wraith'));
  assert.match(refreshed.bio, /Updated canon bio/);
  assert.equal((await User.countDocuments({ outriderAgentId: 'faction-neon-wraith' })), 1);
});