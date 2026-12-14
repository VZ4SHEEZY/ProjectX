'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const ReferralProfile = require('../models/ReferralProfile');
const { ensureReferralProfile } = require('../services/referralEconomy');
const { attributeSignupReferral } = require('../services/referralAttribution');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('signup attributes referral and increments referrer count', async () => {
  const referrerUser = await User.create({
    username: 'referrer01',
    email: 'referrer01@example.invalid',
    password: 'test-password-123',
    faction: 'Unaffiliated',
  });
  const refProfile = await ensureReferralProfile(referrerUser);
  const signup = await User.create({
    username: 'joiner01',
    email: 'joiner01@example.invalid',
    password: 'test-password-123',
    faction: 'Unaffiliated',
  });
  const result = await attributeSignupReferral(signup, refProfile.code);
  assert.equal(result.attributed, true);
  const joinerProfile = await ReferralProfile.findOne({ user: signup._id }).lean();
  assert.equal(String(joinerProfile.referredBy), String(referrerUser._id));
  const updatedReferrer = await ReferralProfile.findOne({ user: referrerUser._id }).lean();
  assert.equal(updatedReferrer.attributionCount, 1);
});