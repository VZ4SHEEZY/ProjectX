'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { seedCanonicalFactionDiplomacy, diplomacyForFaction, listPublicDiplomacy } = require('../services/factionDiplomacy');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await seedCanonicalFactionDiplomacy();
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('canonical diplomacy seeds are public and non-combat', async () => {
  const all = await listPublicDiplomacy();
  assert.ok(all.length >= 4);
  assert.ok(all.every(row => row.combatImplications === false));
});

test('faction diplomacy query returns counterparties', async () => {
  const edges = await diplomacyForFaction('neon_wraith');
  assert.ok(edges.some(e => e.counterpartyFactionKey === 'chrome_legion' && e.kind === 'rivalry'));
});