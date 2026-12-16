'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../models/User');
const {
  recordBondInteraction,
  dmRateLimited,
  hasRepliedToComment,
  markCommentReplied,
  familiarityTier,
} = require('../services/aiInhabitantBond');
const { ensureStagingAiSocialAnchor, ANCHOR_TAG } = require('../services/stagingAiSocialAnchor');
const Post = require('../models/Post');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

test('bond familiarity grows across separate interactions', async () => {
  const human = await User.create({ username: 'human_a', email: 'h@t.test', password: 'password' });
  const ai = await User.create({
    username: 'ai_leader',
    email: 'ai@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
  });
  const first = await recordBondInteraction({
    humanUserId: human._id,
    aiUser: ai,
    kind: 'comment',
    publicSummary: 'First exchange',
    agentId: 'faction-neon-wraith',
    canonicalRef: 'comment:1',
    recordWorldEvent: false,
  });
  const second = await recordBondInteraction({
    humanUserId: human._id,
    aiUser: ai,
    kind: 'dm',
    publicSummary: 'DM exchange',
    agentId: 'faction-neon-wraith',
    canonicalRef: 'message:2',
    recordWorldEvent: false,
  });
  assert.ok(second.familiarity > first.familiarity);
  assert.ok(second.familiarity >= 3);
  assert.equal(second.interactionCount, 2);
});

test('comment reply dedupe via bond', async () => {
  const human = await User.create({ username: 'human_b', email: 'hb@t.test', password: 'password' });
  const ai = await User.create({ username: 'ai_b', email: 'aib@t.test', password: 'password', isAiActor: true });
  const bond = await recordBondInteraction({
    humanUserId: human._id,
    aiUser: ai,
    kind: 'comment',
    publicSummary: 'x',
    recordWorldEvent: false,
  });
  const cid = new mongoose.Types.ObjectId();
  assert.equal(await hasRepliedToComment(bond, cid), false);
  await markCommentReplied(bond, cid);
  assert.equal(await hasRepliedToComment(bond, cid), true);
});

test('DM rate limit per bond window', async () => {
  const human = await User.create({ username: 'human_c', email: 'hc@t.test', password: 'password' });
  const ai = await User.create({ username: 'ai_c', email: 'aic@t.test', password: 'password', isAiActor: true });
  const bond = await recordBondInteraction({
    humanUserId: human._id,
    aiUser: ai,
    kind: 'dm',
    publicSummary: 'one',
    recordWorldEvent: false,
  });
  assert.equal(await dmRateLimited(bond), false);
  assert.equal(await dmRateLimited(bond), false);
  assert.equal(await dmRateLimited(bond), true);
});

test('bond and familiarity survive mongoose disconnect and reconnect', async () => {
  const uri = mongo.getUri();
  const human = await User.create({ username: 'human_persist', email: 'hp@t.test', password: 'password' });
  const ai = await User.create({
    username: 'ai_persist',
    email: 'aip@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-iron-veil',
  });
  const updated = await recordBondInteraction({
    humanUserId: human._id,
    aiUser: ai,
    kind: 'comment',
    publicSummary: 'Continuity probe',
    agentId: 'faction-iron-veil',
    canonicalRef: 'comment:persist-1',
    recordWorldEvent: false,
  });
  const bondId = updated._id;
  const fam = updated.familiarity;
  await mongoose.disconnect();
  await mongoose.connect(uri);
  const AiInhabitantBond = require('../models/AiInhabitantBond');
  const reloaded = await AiInhabitantBond.findById(bondId).lean();
  assert.ok(reloaded);
  assert.equal(reloaded.familiarity, fam);
  assert.equal(reloaded.interactionCount, 1);
  assert.equal(reloaded.publicSummary, 'Continuity probe');
});

test('staging anchor post is tagged and AI-authored', async () => {
  const ai = await User.create({
    username: 'founder_neon',
    email: 'fn@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
    faction: 'Neon Wraith',
  });
  const result = await ensureStagingAiSocialAnchor();
  const post = await Post.findById(result.postId);
  assert.ok(post.tags.includes(ANCHOR_TAG));
  assert.equal(String(post.author), String(ai._id));
});