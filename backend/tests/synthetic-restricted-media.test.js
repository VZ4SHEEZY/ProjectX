'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const Block = require('../models/Block');
const Follow = require('../models/Follow');
const Friendship = require('../models/Friendship');
const User = require('../models/User');
const { canViewPost } = require('../services/accessPolicy');

const original = { blockExists: Block.exists, followExists: Follow.exists, friendshipExists: Friendship.exists, userExists: User.exists };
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

const SYNTHETIC_NSFW_URL = 'https://synthetic.cyberdope.test/restricted/nsfw-sample.jpg';
const SYNTHETIC_SUBSCRIBER_URL = 'https://synthetic.cyberdope.test/restricted/subscribers-only.mp4';

const ownerId = new mongoose.Types.ObjectId();
const minorViewer = { _id: new mongoose.Types.ObjectId(), isAgeVerified: false };
const verifiedViewer = { _id: new mongoose.Types.ObjectId(), isAgeVerified: true };

test('synthetic NSFW media fails closed for unverified viewers', async () => {
  const post = {
    author: ownerId,
    type: 'image',
    visibility: 'public',
    isNSFW: true,
    mediaUrl: SYNTHETIC_NSFW_URL,
    status: 'published',
  };
  const owner = { _id: ownerId, profilePrivacy: 'public', faction: 'Unaffiliated' };
  assert.equal((await canViewPost(minorViewer, post, owner)).reason, 'age_verification_required');
  // Release 1A: hasVerifiedAge() fails closed when no authoritative provider assertion is bound.
  const verifiedAttempt = await canViewPost(verifiedViewer, post, owner);
  assert.equal(verifiedAttempt.allowed, false);
  assert.equal(verifiedAttempt.reason, 'age_verification_required');
});

test('synthetic subscriber media fails closed without entitlement', async () => {
  const post = {
    author: ownerId,
    type: 'video',
    visibility: 'subscribers',
    mediaUrl: SYNTHETIC_SUBSCRIBER_URL,
    status: 'published',
  };
  const owner = { _id: ownerId, profilePrivacy: 'public', faction: 'Unaffiliated' };
  assert.equal((await canViewPost(verifiedViewer, post, owner)).reason, 'subscription_required');
});