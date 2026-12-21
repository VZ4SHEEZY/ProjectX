'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Block = require('../models/Block');
const Follow = require('../models/Follow');
const Friendship = require('../models/Friendship');
const User = require('../models/User');
const { canViewCollection } = require('../services/contentCollectionPolicy');

const original = {
  blockExists: Block.exists,
  followExists: Follow.exists,
  friendshipExists: Friendship.exists,
  userExists: User.exists,
};
test.beforeEach(() => {
  Block.exists = async () => null;
  Follow.exists = async () => null;
  Friendship.exists = async () => null;
  User.exists = async () => null;
});
test.after(() => {
  Object.assign(Block, { exists: original.blockExists });
  Object.assign(Follow, { exists: original.followExists });
  Object.assign(Friendship, { exists: original.friendshipExists });
  Object.assign(User, { exists: original.userExists });
});

const ownerId = new mongoose.Types.ObjectId();
const followerId = new mongoose.Types.ObjectId();
const strangerId = new mongoose.Types.ObjectId();

const owner = { _id: ownerId, profilePrivacy: 'public', isActive: true, faction: 'Unaffiliated' };

test('draft collection hidden from strangers', async () => {
  const collection = { author: ownerId, status: 'draft', visibility: 'public' };
  const result = await canViewCollection({ _id: strangerId }, collection, owner);
  assert.equal(result.allowed, false);
});

test('followers collection requires follow', async () => {
  const collection = { author: ownerId, status: 'published', visibility: 'followers' };
  const stranger = await canViewCollection({ _id: strangerId }, collection, owner);
  assert.equal(stranger.allowed, false);
  assert.equal(stranger.reason, 'followers_required');
});