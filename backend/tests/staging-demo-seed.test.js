'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { seedStagingDemoDataset, removeStagingDemoDataset, DATASET_ID } = require('../services/stagingDemoSeed');
const User = require('../models/User');
const Post = require('../models/Post');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri('staging-demo-test'));
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('staging demo seed is idempotent and preserves QA users', async () => {
  await User.create({
    username: 'qa_review52_primary',
    email: 'qa_review52_primary@example.invalid',
    password: 'qa-password',
    isQaAccount: true,
  });
  const first = await seedStagingDemoDataset({ datasetId: DATASET_ID, replace: true });
  assert.equal(first.mode, 'replace');
  assert.equal(first.creators.length, 20);
  assert.ok(first.posts.total >= 12);
  const postsAfterFirst = await Post.countDocuments({ tags: `demo_dataset_${DATASET_ID}` });
  const second = await seedStagingDemoDataset({ datasetId: DATASET_ID });
  assert.equal(second.mode, 'additive');
  assert.equal(second.creators.length, 20);
  const postsAfterSecond = await Post.countDocuments({ tags: `demo_dataset_${DATASET_ID}` });
  assert.equal(postsAfterFirst, postsAfterSecond);
  const demoUsers = await User.countDocuments({ isStagingDemo: true });
  const qaUsers = await User.countDocuments({ isQaAccount: true });
  assert.equal(demoUsers, 20);
  assert.equal(qaUsers, 1);
  const videos = await Post.countDocuments({ type: 'video' });
  assert.ok(videos >= 10);
  await removeStagingDemoDataset(DATASET_ID);
  assert.equal(await User.countDocuments({ isStagingDemo: true }), 0);
  assert.equal(await User.countDocuments({ isQaAccount: true }), 1);
});