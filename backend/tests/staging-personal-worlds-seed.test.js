'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { seedPersonalWorldsShowcase, WORLDS } = require('../services/stagingPersonalWorldsSeed');
const User = require('../models/User');
const ProfileModule = require('../models/ProfileModule');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri('personal-worlds-test'));
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('personal worlds seed is idempotent with distinct layouts', async () => {
  const first = await seedPersonalWorldsShowcase({});
  assert.equal(first.ok, true);
  assert.equal(first.worlds.length, 3);
  const second = await seedPersonalWorldsShowcase({});
  assert.equal(second.worlds.length, 3);
  const layouts = new Set(second.worlds.map(w => w.layoutStyle));
  assert.equal(layouts.size, 3);
  const users = await User.find({ username: { $in: WORLDS.map(w => w.username) } });
  assert.equal(users.length, 3);
  const modules = await ProfileModule.countDocuments({});
  assert.ok(modules >= 3);
});