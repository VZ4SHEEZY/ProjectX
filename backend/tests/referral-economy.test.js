'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const { getReferralSummary, publicTierTable } = require('../services/referralEconomy');
const { tierForAttributionCount } = require('../services/referralTiers');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('tier table is ordered and capped at sovereign', () => {
  const tiers = publicTierTable();
  assert.ok(tiers.length >= 5);
  assert.equal(tiers[tiers.length - 1].id, 'sovereign');
  assert.equal(tierForAttributionCount(0).current.id, 'spark');
  assert.equal(tierForAttributionCount(100).current.id, 'sovereign');
});

test('referral summary creates a unique code without payout flag', async () => {
  const user = await User.create({
    username: 'ref_user_01',
    email: 'ref_user_01@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  const summary = await getReferralSummary(user);
  assert.match(summary.code, /^[A-Z0-9]+-REFUSER01-\d{4}$/);
  assert.equal(summary.payoutsEnabled, false);
  assert.equal(summary.tier.id, 'spark');
  const again = await getReferralSummary(user);
  assert.equal(again.code, summary.code);
});