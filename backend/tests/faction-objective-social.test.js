'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../models/User');
const Post = require('../models/Post');
const FactionCollectiveObjective = require('../models/FactionCollectiveObjective');
const { recordContribution } = require('../services/factionCollectiveObjectives');
const { milestoneTag } = require('../services/factionObjectiveSocial');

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

test('objective progress emits one founding-leader milestone post per threshold', async () => {
  await User.create({
    username: 'ai_faction_neon_wraith',
    email: 'nw@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
    faction: 'Neon Wraith',
  });
  await FactionCollectiveObjective.create({
    objectiveId: 'obj_neon_wraith_staging_primary',
    factionKey: 'neon_wraith',
    title: 'Test objective',
    targetPoints: 100,
    currentPoints: 0,
    status: 'active',
  });
  const human = new mongoose.Types.ObjectId();
  for (let i = 0; i < 30; i += 1) {
    await recordContribution({ factionKey: 'neon_wraith', userId: human, points: 1, source: 'human' });
  }
  const tag = milestoneTag('obj_neon_wraith_staging_primary', 25);
  const post = await Post.findOne({ tags: tag });
  assert.ok(post);
  assert.match(post.description, /25%/);
  const dup = await Post.countDocuments({ tags: tag });
  assert.equal(dup, 1);
});