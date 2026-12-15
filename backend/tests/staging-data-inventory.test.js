'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { seedStagingDemoDataset, DATASET_ID } = require('../services/stagingDemoSeed');
const { collectStagingDataInventory } = require('../services/stagingDataInventory');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri('staging-inventory-test'));
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('inventory reflects demonstration dataset counts', async () => {
  await seedStagingDemoDataset({ datasetId: DATASET_ID, replace: true });
  const inv = await collectStagingDataInventory({ datasetId: DATASET_ID });
  assert.equal(inv.demonstration.creators, 20);
  assert.ok(inv.demonstration.videos >= 10);
  assert.ok(inv.platform.feedEligiblePublicVideos >= 10);
});