'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const {
  contributionEventId,
  pointsFromContributionCount,
  aggregateFactionAgentContributions,
} = require('../services/factionAgentContributionScoring');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('contribution event ids are stable per canonical ref', () => {
  const a = contributionEventId('post:abc');
  const b = contributionEventId('post:abc');
  assert.equal(a, b);
  assert.notEqual(a, contributionEventId('post:def'));
});

test('duplicate canonical refs count once per faction', async () => {
  const base = {
    contractVersion: '1',
    eventType: 'faction.agent_contribution',
    spaceId: 'hub',
    actorAgentIds: ['faction-neon_wraith'],
    visibility: 'public',
    occurredAt: new Date(),
    payload: { canonicalRef: 'post:1', factionKey: 'neon_wraith', contributionKind: 'post' },
  };
  await OutriderWorldEvent.create({ ...base, eventId: contributionEventId('post:1') });
  await OutriderWorldEvent.create({
    ...base,
    eventId: 'evt_other',
    payload: { ...base.payload, canonicalRef: 'post:1' },
  });
  await OutriderWorldEvent.create({
    ...base,
    eventId: contributionEventId('post:2'),
    payload: { ...base.payload, canonicalRef: 'post:2' },
  });
  const totals = await aggregateFactionAgentContributions();
  assert.equal(totals.neon_wraith, 2);
  assert.ok(pointsFromContributionCount(2) > 0);
});