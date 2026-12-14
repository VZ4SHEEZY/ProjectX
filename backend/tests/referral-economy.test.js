'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const ReferralProfile = require('../models/ReferralProfile');
const Tip = require('../models/Tip');
const { getReferralSummary, publicTierTable } = require('../services/referralEconomy');
const { tierForAttributionCount } = require('../services/referralTiers');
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

test('referral summary includes read-only tip volume from referred creators', async () => {
  const referrer = await User.create({
    username: 'ref_tip_referrer',
    email: 'ref_tip_referrer@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  await ReferralProfile.create({
    user: referrer._id,
    code: 'NEON-REFERRER-9999',
    attributionCount: 0,
  });
  const creator = await User.create({
    username: 'ref_tip_creator',
    email: 'ref_tip_creator@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  await attributeSignupReferral(creator, 'NEON-REFERRER-9999');
  const sender = await User.create({
    username: 'ref_tip_sender',
    email: 'ref_tip_sender@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  const wallet = '0x0000000000000000000000000000000000000001';
  await Tip.create({
    sender: sender._id,
    creator: creator._id,
    amount: '1',
    amountUnits: 'USDC',
    creatorAmount: '0.8',
    platformAmount: '0.2',
    idempotencyKey: 'referral-economy-tip-1',
    senderWallet: wallet,
    creatorWallet: wallet,
    routerAddress: wallet,
    treasuryAddress: wallet,
    tokenAddress: wallet,
    expiresAt: new Date(Date.now() + 60_000),
    txStatus: 'confirmed',
  });
  const summary = await getReferralSummary(referrer);
  assert.equal(summary.referredCreatorActivity.confirmedTips, 1);
  assert.equal(summary.referredCreatorActivity.referredCreators, 1);
  assert.equal(summary.payoutsEnabled, false);
});