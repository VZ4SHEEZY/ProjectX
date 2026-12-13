'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const ProgressionProjection = require('../models/ProgressionProjection');
const { seedStagingProgressionDemo, removeStagingProgressionDemo } = require('../services/stagingProgressionSeed');
const { getUserProgression } = require('../progression/product/read-service');
const { DEMO_CONTEXT_ID } = require('../progression/product/staging-demo');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  process.env.USER_FACING_PROGRESSION_ENABLED = 'true';
  process.env.VITE_USER_FACING_PROGRESSION_ENABLED = 'true';
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('seeds personal and faction demonstration projections idempotently', async () => {
  const user = await User.create({
    username: 'qa_review52_primary',
    email: 'qa@example.invalid',
    password: 'test-hash',
    isAgeVerified: true,
  });
  const faction = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith', color: '#39FF14' });
  await FactionMembership.create({ user: user._id, faction: faction._id, status: 'active' });

  const first = await seedStagingProgressionDemo({ usernames: ['qa_review52_primary'], factionNames: ['Neon Wraith'] });
  assert.equal(first.ok, true);
  assert.equal(first.contextId, DEMO_CONTEXT_ID);

  const second = await seedStagingProgressionDemo({ usernames: ['qa_review52_primary'], factionNames: ['Neon Wraith'] });
  assert.equal(second.ok, true);
  const count = await ProgressionProjection.countDocuments({ projectionContextId: DEMO_CONTEXT_ID });
  assert.equal(count, 2);

  const view = await getUserProgression(String(user._id));
  assert.equal(view.projectionState, 'available');
  assert.equal(view.dataSource, 'staging_demonstration');
  assert.equal(view.faction.state, 'affiliated');
  assert.ok(view.level >= 10);

  const factionRow = await ProgressionProjection.findOne({ scope: 'faction', subjectId: 'neon_wraith' }).select('+checkpoint').lean();
  assert.equal(factionRow.checkpoint.stagingDemonstration, true);
  assert.ok(factionRow.checkpoint.total > 0);

  const removed = await removeStagingProgressionDemo();
  assert.ok(removed.deleted >= 2);
});

test('reports missing users without throwing', async () => {
  const result = await seedStagingProgressionDemo({ usernames: ['nobody_on_staging'] });
  assert.equal(result.ok, false);
  assert.equal(result.error, 'NO_TARGET_USERS');
});