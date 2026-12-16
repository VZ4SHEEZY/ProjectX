'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'faction-membership-test-secret';

const User = require('../models/User');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const factionsRouter = require('../routes/factions');

let mongo;
const app = express();
app.use(express.json());
app.use('/api/factions', factionsRouter);

const tokenFor = user => jwt.sign({ userId: user._id }, process.env.JWT_SECRET);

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

test('join creates membership and syncs user faction fields', async () => {
  const faction = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith', color: '#ff00ff', status: 'active' });
  const user = await User.create({
    username: 'joiner_a',
    email: 'joiner-a@example.test',
    password: 'password',
    faction: 'Unaffiliated',
  });

  const response = await request(app)
    .post(`/api/factions/${faction.key}/join`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.outcome, 'joined');
  assert.equal(await FactionMembership.countDocuments({ user: user._id, status: 'active' }), 1);
  const refreshed = await User.findById(user._id);
  assert.equal(refreshed.faction, 'Neon Wraith');
});

test('join is idempotent when already a member', async () => {
  const faction = await Faction.create({ key: 'iron_veil', name: 'Iron Veil', status: 'active' });
  const user = await User.create({
    username: 'member_b',
    email: 'member-b@example.test',
    password: 'password',
    faction: 'Iron Veil',
  });
  await FactionMembership.create({ user: user._id, faction: faction._id, status: 'active' });

  const response = await request(app)
    .post(`/api/factions/${faction.key}/join`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.outcome, 'already_member');
});

test('zodiac-assigned members cannot leave or switch factions', async () => {
  const faction = await Faction.create({ key: 'quantum_veil', name: 'Quantum Veil', status: 'active' });
  const other = await Faction.create({ key: 'void_circuit', name: 'Void Circuit', status: 'active' });
  const user = await User.create({
    username: 'zodiaclocked',
    email: 'zodiaclocked@example.test',
    password: 'password',
    faction: 'Quantum Veil',
  });
  await FactionMembership.create({
    user: user._id,
    faction: faction._id,
    status: 'active',
    source: 'zodiac_signup',
  });

  const leaveBlocked = await request(app)
    .post(`/api/factions/${faction.key}/leave`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);
  assert.equal(leaveBlocked.status, 403);

  const joinBlocked = await request(app)
    .post(`/api/factions/${other.key}/join`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);
  assert.equal(joinBlocked.status, 403);
});

test('switching factions requires leave first', async () => {
  const a = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith', status: 'active' });
  const b = await Faction.create({ key: 'void_circuit', name: 'Void Circuit', status: 'active' });
  const user = await User.create({
    username: 'switcher',
    email: 'switcher@example.test',
    password: 'password',
    faction: 'Neon Wraith',
  });
  await FactionMembership.create({ user: user._id, faction: a._id, status: 'active' });

  const blocked = await request(app)
    .post(`/api/factions/${b.key}/join`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);
  assert.equal(blocked.status, 409);

  await request(app)
    .post(`/api/factions/${a.key}/leave`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);
  const joined = await request(app)
    .post(`/api/factions/${b.key}/join`)
    .set('Authorization', `Bearer ${tokenFor(user)}`);
  assert.equal(joined.status, 200);
  assert.equal((await User.findById(user._id)).faction, 'Void Circuit');
});

test('faction detail exposes membership benefits and memory timeline arrays', async () => {
  const faction = await Faction.create({ key: 'gold_syndicate', name: 'Gold Syndicate', status: 'active' });
  const response = await request(app).get(`/api/factions/${faction.key}`);
  assert.equal(response.status, 200);
  assert.ok(response.body.data.membershipBenefits?.safeguards);
  assert.ok(Array.isArray(response.body.data.foundingLeaderMemory));
  assert.ok(Array.isArray(response.body.data.civilizationHistory));
});