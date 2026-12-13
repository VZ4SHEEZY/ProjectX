'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const PlatformRole = require('../models/PlatformRole');
const { hasPlatformRole } = require('../services/platformAuthorization');
const { platformOwnerUserId, DEFAULT_PLATFORM_OWNER_USER_ID } = require('../config/platformOwner');
const { bootstrapStagingPlatformOwner } = require('../services/stagingPlatformOwnerBootstrap');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  process.env.NODE_ENV = 'staging';
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('only the canonical platform owner id receives admin authority', async () => {
  const ownerId = platformOwnerUserId();
  const impostor = await User.create({
    username: 'fake_admin',
    email: 'fake@example.invalid',
    password: 'not-a-real-secret',
    isAdmin: true,
  });
  await PlatformRole.create({ user: impostor._id, role: 'platform_owner', state: 'active' });
  assert.equal(await hasPlatformRole(impostor, 'admin'), false);
  assert.equal(await hasPlatformRole(impostor, 'platform_owner'), false);

  const owner = await User.create({
    _id: ownerId,
    username: 'vz4sheezy',
    email: 'vz@example.invalid',
    password: 'not-a-real-secret',
  });
  assert.equal(await hasPlatformRole(owner, 'admin'), true);
  assert.equal(await hasPlatformRole(owner, 'platform_owner'), true);
});

test('saving a non-owner cannot retain isAdmin', async () => {
  const user = await User.create({
    username: 'qa_person',
    email: 'qa@example.invalid',
    password: 'not-a-real-secret',
    isAdmin: true,
  });
  const refreshed = await User.findById(user._id).lean();
  assert.equal(refreshed.isAdmin, false);
});

test('staging bootstrap restores vz4sheezy and revokes other administrators', async () => {
  const rogue = await User.create({
    username: 'gate6y_muf8c4cv',
    email: 'rogue@example.invalid',
    password: 'not-a-real-secret',
    isAdmin: true,
  });
  await PlatformRole.create({ user: rogue._id, role: 'platform_owner', state: 'active' });

  const result = await bootstrapStagingPlatformOwner();
  assert.equal(result.ok, true);
  assert.equal(result.owner.id, DEFAULT_PLATFORM_OWNER_USER_ID);
  assert.equal(result.owner.username, 'vz4sheezy');

  const owner = await User.findById(platformOwnerUserId()).lean();
  assert.equal(owner.isAdmin, true);
  const stillRogue = await User.findById(rogue._id).lean();
  assert.equal(stillRogue.isAdmin, false);
  assert.equal(await PlatformRole.exists({ user: rogue._id, role: 'platform_owner', state: 'active' }), null);
});