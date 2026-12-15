'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../models/User');
const Post = require('../models/Post');
const FactionCollectiveObjective = require('../models/FactionCollectiveObjective');
const { maybeEmitRecruitmentPost, recruitmentTag } = require('../services/factionRecruitmentSocial');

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

test('recruitment post is deduped per faction per UTC day', async () => {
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
    title: 'Test',
    targetPoints: 100,
    currentPoints: 10,
    status: 'active',
  });
  const day = '2026-12-15';
  const first = await maybeEmitRecruitmentPost({ factionKey: 'neon_wraith', dayUtc: day });
  const second = await maybeEmitRecruitmentPost({ factionKey: 'neon_wraith', dayUtc: day });
  assert.ok(first);
  assert.equal(second, null);
  const tag = recruitmentTag('neon_wraith', day);
  assert.equal(await Post.countDocuments({ tags: tag }), 1);
  assert.match(first.content, /Collective objective 10%/);
});