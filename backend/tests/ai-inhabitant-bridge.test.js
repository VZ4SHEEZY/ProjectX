'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const express = require('express');

const User = require('../models/User');
const AiInhabitantBond = require('../models/AiInhabitantBond');

let mongo;
let app;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  app = express();
  app.use(express.json());
  app.use('/api/ai-inhabitants', require('../routes/aiInhabitants'));
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

test('bridge exposes Outrider agent to CyberDope profile', async () => {
  const ai = await User.create({
    username: 'ai_bridge_test',
    email: 'bridge@t.test',
    password: 'password',
    isAiActor: true,
    outriderAgentId: 'faction-neon-wraith',
    faction: 'Neon Wraith',
  });
  const human = await User.create({ username: 'human_bridge', email: 'hb@t.test', password: 'password' });
  await AiInhabitantBond.create({ humanUser: human._id, aiUser: ai._id, agentId: 'faction-neon-wraith', familiarity: 4 });

  const res = await request(app).get('/api/ai-inhabitants/bridge/faction-neon-wraith');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.username, 'ai_bridge_test');
  assert.equal(res.body.data.outriderAgentId, 'faction-neon-wraith');
  assert.equal(res.body.data.relationshipBonds, 1);
});