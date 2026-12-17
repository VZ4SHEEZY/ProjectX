'use strict';

process.env.NODE_ENV = 'staging';
process.env.PROGRESSION_OPERATIONS_ENABLED = 'false';
process.env.USER_FACING_PROGRESSION_ENABLED = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const ProgressionOutbox = require('../models/ProgressionOutbox');
const { getParticipationLedger } = require('../progression/product/participation-ledger');

let mongod;

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('participation ledger summarizes beneficiary outbox rows', async () => {
  const beneficiaryId = new mongoose.Types.ObjectId().toString();
  await ProgressionOutbox.create([
    {
      eventId: 'evt_create_1',
      event: { beneficiaryId, eventType: 'creation.published', activityClass: 'CREATE' },
      status: 'pending',
    },
    {
      eventId: 'evt_engage_1',
      event: { beneficiaryId, eventType: 'engagement.received', activityClass: 'ENGAGE' },
      status: 'processed',
    },
  ]);
  const ledger = await getParticipationLedger(beneficiaryId);
  assert.equal(ledger.counts.pending, 1);
  assert.equal(ledger.counts.processed, 1);
  assert.equal(ledger.recentActivity.length, 2);
  assert.ok(ledger.earningRules.length >= 4);
  assert.ok(ledger.pipelineEstimate?.approximatePoints >= 5);
  assert.equal(ledger.recognition.firstSignalEarned, true);
  assert.equal(ledger.recognition.nextCosmeticUnlock.id, 'signal_mark');
});