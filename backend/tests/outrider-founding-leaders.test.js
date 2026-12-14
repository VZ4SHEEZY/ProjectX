'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Faction = require('../models/Faction');
const repository = require('../outrider/persistence/repository');
const { OutriderSeedService } = require('../outrider/services/seedService');
const { leaderAgentId, FACTION_FOUNDERS } = require('../outrider/data/foundingLeaders');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('seed creates founding leader personas and Beaux guardian', async () => {
  const grantedBy = new mongoose.Types.ObjectId();
  const factions = await Faction.create([
    { key: 'neon_wraith', name: 'Neon Wraith', status: 'active' },
    { key: 'iron_veil', name: 'Iron Veil', status: 'active' },
  ]);
  const result = await new OutriderSeedService({ repository }).seed({ factions, grantedBy });
  assert.equal(result.agents.length, 4); // guide + 2 leaders + beaux
  const neon = result.agents.find(a => a.agentId === leaderAgentId('neon_wraith'));
  assert.equal(neon.displayIdentity.name, FACTION_FOUNDERS[0].leaderName);
  const beaux = result.agents.find(a => a.agentId === 'beaux-jaxxsun');
  assert.ok(beaux);
});