'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const CreatorSubscription = require('../models/CreatorSubscription');
const { canViewPost, evaluateAccessExpression, buildContext } = require('../services/accessPolicy');
const {
  hasActiveSubscription,
  upsertSyntheticSubscription,
  isSubscriptionAuthorityEnabled,
} = require('../services/subscriptionEntitlement');

let mongo;

test.before(async () => {
  process.env.SYNTHETIC_SUBSCRIPTIONS_ENABLED = 'true';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  delete process.env.SYNTHETIC_SUBSCRIPTIONS_ENABLED;
  await mongoose.disconnect();
  await mongo.stop();
});

test('synthetic subscriptions gate active, expired, cancelled, and revoked states', async () => {
  const creator = await User.create({
    username: 'sub_creator',
    email: 'sub_creator@example.invalid',
    password: 'password123456',
    isCreator: true,
    subscriptionTiers: [{ name: 'Tier A', price: 5, benefits: ['x'], isActive: true }],
  });
  const patron = await User.create({
    username: 'sub_patron',
    email: 'sub_patron@example.invalid',
    password: 'password123456',
  });
  const tierId = creator.subscriptionTiers[0]._id;
  await upsertSyntheticSubscription({
    subscriberId: patron._id,
    creatorId: creator._id,
    tierId,
    status: 'active',
    expiresAt: new Date(Date.now() + 86400000),
  });
  assert.equal(await hasActiveSubscription(patron._id, creator._id), true);

  await CreatorSubscription.updateOne(
    { subscriber: patron._id, creator: creator._id },
    { $set: { status: 'expired', expiresAt: new Date(Date.now() - 1000) } },
  );
  assert.equal(await hasActiveSubscription(patron._id, creator._id), false);

  await CreatorSubscription.updateOne(
    { subscriber: patron._id, creator: creator._id },
    { $set: { status: 'cancelled' } },
  );
  assert.equal(await hasActiveSubscription(patron._id, creator._id), false);
});

test('subscriber post access unlocks only with active entitlement', async () => {
  const creator = await User.create({
    username: 'gate_creator',
    email: 'gate_creator@example.invalid',
    password: 'password123456',
    isCreator: true,
    profilePrivacy: 'public',
    subscriptionTiers: [{ name: 'Patron', price: 3, benefits: [], isActive: true }],
  });
  const viewer = await User.create({
    username: 'gate_viewer',
    email: 'gate_viewer@example.invalid',
    password: 'password123456',
  });
  const post = {
    author: creator._id,
    type: 'video',
    visibility: 'subscribers',
    status: 'published',
    mediaUrl: 'https://synthetic.cyberdope.test/restricted/subscribers-only.mp4',
  };
  const owner = { _id: creator._id, profilePrivacy: 'public', faction: 'Unaffiliated' };
  assert.equal((await canViewPost(viewer, post, owner)).reason, 'subscription_required');

  await upsertSyntheticSubscription({
    subscriberId: viewer._id,
    creatorId: creator._id,
    status: 'active',
    expiresAt: new Date(Date.now() + 86400000),
  });
  assert.equal((await canViewPost(viewer, post, owner)).allowed, true);
});

test('access expressions honor subscribed context for modules', async () => {
  const owner = { _id: new mongoose.Types.ObjectId() };
  const viewer = { _id: new mongoose.Types.ObjectId() };
  const subscribedContext = await buildContext(viewer, owner);
  subscribedContext.subscribed = true;
  const locked = evaluateAccessExpression(subscribedContext, { op: 'predicate', type: 'subscribers' });
  assert.equal(locked.allowed, true);
  const lockedGuest = evaluateAccessExpression({ subscribed: false }, { op: 'predicate', type: 'subscribers' });
  assert.equal(lockedGuest.allowed, false);
});

test('revoked and expired patrons lose subscriber media access', async () => {
  const creator = await User.create({
    username: 'revoke_creator',
    email: 'revoke_creator@example.invalid',
    password: 'password123456',
    isCreator: true,
    profilePrivacy: 'public',
    subscriptionTiers: [{ name: 'Patron', price: 3, benefits: [], isActive: true }],
  });
  const viewer = await User.create({
    username: 'revoke_viewer',
    email: 'revoke_viewer@example.invalid',
    password: 'password123456',
  });
  const post = {
    author: creator._id,
    type: 'video',
    visibility: 'subscribers',
    status: 'published',
    mediaUrl: 'https://synthetic.cyberdope.test/restricted/subscribers-only.mp4',
  };
  const owner = { _id: creator._id, profilePrivacy: 'public', faction: 'Unaffiliated' };
  await upsertSyntheticSubscription({
    subscriberId: viewer._id,
    creatorId: creator._id,
    status: 'active',
    expiresAt: new Date(Date.now() + 86400000),
  });
  assert.equal((await canViewPost(viewer, post, owner)).allowed, true);
  await CreatorSubscription.updateOne(
    { subscriber: viewer._id, creator: creator._id },
    { $set: { status: 'revoked', expiresAt: new Date(Date.now() - 1000) } },
  );
  assert.equal((await canViewPost(viewer, post, owner)).reason, 'subscription_required');
});

test('authority disabled outside staging flag', () => {
  const prev = process.env.SYNTHETIC_SUBSCRIPTIONS_ENABLED;
  process.env.SYNTHETIC_SUBSCRIPTIONS_ENABLED = 'false';
  assert.equal(isSubscriptionAuthorityEnabled(), false);
  process.env.SYNTHETIC_SUBSCRIPTIONS_ENABLED = prev;
});