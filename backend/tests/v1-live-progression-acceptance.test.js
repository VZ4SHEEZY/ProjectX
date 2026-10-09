'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
process.env.JWT_SECRET = 'local-progression-acceptance-only';
process.env.USER_FACING_PROGRESSION_ENABLED = 'true';
process.env.VITE_USER_FACING_PROGRESSION_ENABLED = 'true';
process.env.PROGRESSION_ROLLOUT_STAGE = '4';
const User = require('../models/User');
const Faction = require('../models/Faction');
const Membership = require('../models/FactionMembership');
const Outbox = require('../models/ProgressionOutbox');
const Event = require('../models/ProgressionActivityEvent');
const Decision = require('../models/ProgressionQualificationDecision');
const Contribution = require('../models/ProgressionContributionResult');
const Projection = require('../models/ProgressionProjection');
const persistence = require('../progression/persistence/service');
const { processNext } = require('../progression/runtime/worker');
const { produceActivity } = require('../progression/runtime/event-producer');
const policy = require('../progression/policies/release-3-production-candidate-v1');
const identity = { policyId: policy.policyId, version: policy.version, artifactDigest: policy.artifactDigest };
const app = express();
app.use(express.json());
app.use('/api/posts', require('../routes/posts'));
app.use('/api/progression', require('../routes/progression'));
const auth = user => ({ Authorization: `Bearer ${jwt.sign({ userId: String(user._id) }, process.env.JWT_SECRET)}` });
let mongo, member, independent, results;
test.before(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 }, binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
  for (const migration of ['004-release-3b-shadow-foundation','005-release-3c-shadow-ingestion','007-release-3x-live-pipeline']) await require('../migrations/'+migration).applyMigration();
  await persistence.appendPolicy(policy.artifact);
  member = await User.create({ username: 'member-local', email: 'member@example.invalid', password: 'local-test-only', faction: 'Neon Wraith' });
  independent = await User.create({ username: 'independent-local', email: 'independent@example.invalid', password: 'local-test-only', faction: 'Unaffiliated' });
  const faction = await Faction.create({ key: 'neon_wraith', name: 'Neon Wraith' });
  await Membership.create({ user: member._id, faction: faction._id, joinedAt: new Date(0), status: 'active' });
});
test.after(async () => { await mongoose.disconnect(); await mongo.stop(); });
test('real user post activity qualifies and reaches separate personal/faction projections', async () => {
  results = [];
  for (const user of [member, independent]) {
    const created = await request(app).post('/api/posts').set(auth(user)).send({ type: 'text', content: 'Local acceptance activity', actorId: independent._id, beneficiaryId: independent._id, contribution: 999999, principal: 'payments', evidence: [{ trustConfidence: 1 }], faction: 'Quantum Veil' });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    const item = await Outbox.findOne({ 'event.object.id': created.body.data._id }).select('+event +evidence');
    assert.equal(item.event.actorId, String(user._id));
    assert.equal(item.event.beneficiaryId, String(user._id));
    assert.equal(item.event.provenance.producer, 'user-api');
    assert.deepEqual(item.event.facts, {});
    assert.deepEqual(item.evidence, []);
    const result = await processNext({ policyIdentity: identity, processingScope: { mode: 'bounded', eventIds: [item.eventId] } });
    assert.equal(result.status, 'processed');
    assert.ok(result.advancement.contribution.personal > 0);
    results.push(result);
    const response = await request(app).get('/api/progression/users/'+user._id).set(auth(user));
    assert.equal(response.status, 200);
    assert.equal(response.body.data.projectionState, 'available');
    assert.equal(response.body.data.contribution, result.advancement.personal.contribution);
    assert.doesNotMatch(JSON.stringify(response.body), /trustConfidence|engagementDiversity|allegiance|membershipRef|policyArtifactDigest/);
  }
  assert.ok(results[0].advancement.contribution.faction > 0);
  assert.equal(results[1].advancement.contribution.faction, 0);
  assert.equal(results[1].advancement.faction, null);
  const unaffiliated = await request(app).get('/api/progression/users/'+independent._id).set(auth(independent));
  assert.deepEqual(unaffiliated.body.data.faction, { state: 'unaffiliated' });
});
test('browser and Outrider principals have no progression write path', async () => {
  const before = await Event.countDocuments();
  for (const path of ['/api/progression/events', '/api/progression/scores', '/api/progression/users/'+member._id]) {
    assert.equal((await request(app).post(path).set(auth(member)).send({ score: 999999, principal: 'payments' })).status, 404);
  }
  for (const principal of ['browser','outrider','agent']) await assert.rejects(produceActivity({ principal }), /PRODUCER_UNAUTHORIZED/);
  assert.equal(await Event.countDocuments(), before);
  delete process.env.USER_FACING_PROGRESSION_ENABLED;
  try { assert.equal((await request(app).get('/api/progression/users/'+member._id).set(auth(member))).status, 404); }
  finally { process.env.USER_FACING_PROGRESSION_ENABLED = 'true'; }
});
test('lost projections rebuild from the canonical ledger without duplicate immutable results', async () => {
  const counts = [await Event.countDocuments(), await Decision.countDocuments(), await Contribution.countDocuments()];
  await Projection.deleteMany({});
  const recovered = await persistence.rebuildProjection({ policyIdentity: identity });
  for (const result of results) assert.deepEqual(recovered.personal[result.advancement.beneficiaryId], result.advancement.personal);
  assert.deepEqual(recovered.faction.neon_wraith, results[0].advancement.faction);
  assert.equal(await Event.countDocuments(), counts[0]);
  // Rebuild creates a separately versioned evaluation context; repeat it to prove replay idempotency.
  const derivedCounts = [await Decision.countDocuments(), await Contribution.countDocuments()];
  await persistence.rebuildProjection({ policyIdentity: identity });
  assert.deepEqual([await Decision.countDocuments(), await Contribution.countDocuments()], derivedCounts);
  assert.ok(derivedCounts[0] >= counts[1]);
  assert.ok(derivedCounts[1] >= counts[2]);
});
test('persisted policy accepts its approved finality producer and rejects forged evidence', async () => {
  const { withProgressionOutbox } = require('../progression/runtime/outbox');
  const tx = '0x'+'a'.repeat(64);
  const spec = {
    principal: 'payments', eventType: 'economy.support.final', activityClass: 'TRANSACT', actorId: independent._id, beneficiaryId: member._id,
    occurredAt: '2050-01-01T00:00:00.000Z', object: { type: 'transaction', id: tx }, subject: { type: 'user', id: String(member._id) },
    source: { objectType: 'tip', objectId: new mongoose.Types.ObjectId(), transition: 'finalized', version: 'local-fixture' },
    economic: { amountMinor: '100', currency: 'USDC', state: 'finalized' },
    evidence: [{ type: 'economic_finality', contractVersion: '1.0.0', generation: '1', confidence: 1, lineage: ['local-synthetic-finality'], privacyClassification: 'restricted', retentionClass: 'audit',
      subject: { type: 'transaction', id: tx }, body: { state: 'finalized', authorityRef: 'payment-service', transactionRef: tx, blockRef: '1', confirmationDepth: 3, amountMinor: '100', currency: 'USDC', payerId: String(independent._id), beneficiaryId: String(member._id), recipientId: String(member._id), direction: 'payer_to_beneficiary', amountSign: 'non_negative_magnitude' } }]
  };
  await assert.rejects(produceActivity({ ...spec, principal: 'user', evidence: spec.evidence.map(item => ({ ...item, producer: 'payment-service' })) }), /UNTRUSTED_PRODUCER|UNAUTHORIZED|finality/);
  const item = await withProgressionOutbox(({ enqueue }) => enqueue(spec));
  const result = await processNext({ policyIdentity: identity, processingScope: { mode: 'bounded', eventIds: [item.eventId] } });
  assert.equal(result.status, 'processed', result.error?.message);
  assert.ok(result.advancement.contribution.personal > 0);
  const { canonicalEvidence } = require('../progression/evidence');
  const payload = await produceActivity(spec);
  const forged = canonicalEvidence({ ...payload.evidence[0], evidenceId: undefined, evidenceDigest: undefined, producer: 'outrider' });
  const { validateEvidenceForEvent } = require('../progression/evidence');
  assert.throws(() => validateEvidenceForEvent(payload.event, [forged], { contractVersions: policy.artifact.evidenceContractVersions, producers: { economic_finality: ['payment-service'] }, eligibility: policy.artifact.evidenceEligibility }), /PRODUCER_UNAUTHORIZED/);
});
test('late delivery cannot replace current personal/faction presentation with an older checkpoint', async () => {
  const { withProgressionOutbox } = require('../progression/runtime/outbox');
  const objectId = new mongoose.Types.ObjectId();
  const item = await withProgressionOutbox(({ enqueue }) => enqueue({ principal: 'user', eventType: 'creation.published', activityClass: 'CREATE', actorId: member._id, beneficiaryId: member._id, occurredAt: '2000-01-01T00:00:00.000Z', object: { type: 'post', id: String(objectId) }, subject: { type: 'user', id: String(member._id) }, source: { objectType: 'post', objectId, transition: 'created', version: '1' } }));
  const processed = await processNext({ policyIdentity: identity, processingScope: { mode: 'bounded', eventIds: [item.eventId] } });
  assert.equal(processed.status, 'processed');
  const expected = await persistence.calculateProjection({ policyIdentity: identity });
  const visible = await request(app).get('/api/progression/users/'+member._id).set(auth(member));
  assert.equal(visible.status, 200);
  assert.equal(visible.body.data.contribution, expected.projection.personal[String(member._id)].contribution);
  assert.equal(visible.body.data.faction.contribution, expected.projection.faction.neon_wraith.contributors[String(member._id)]);
  const counts = [await Event.countDocuments(), await Decision.countDocuments(), await Contribution.countDocuments(), await Projection.countDocuments()];
  await Outbox.updateOne({ _id: item._id }, { $set: { status: 'pending', availableAt: new Date(0) } });
  const duplicate = await processNext({ policyIdentity: identity, processingScope: { mode: 'bounded', eventIds: [item.eventId] } });
  assert.equal(duplicate.status, 'processed');
  assert.deepEqual([await Event.countDocuments(), await Decision.countDocuments(), await Contribution.countDocuments(), await Projection.countDocuments()], counts);
  const afterRetry = await request(app).get('/api/progression/users/'+member._id).set(auth(member));
  assert.equal(afterRetry.body.data.contribution, visible.body.data.contribution);
});
