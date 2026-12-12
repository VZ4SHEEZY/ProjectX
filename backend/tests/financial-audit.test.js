const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const {
  appendFinancialAuditEntry,
  verifyFinancialAuditChain,
  payloadDigest,
} = require('../services/financialAudit');
const FinancialAuditEntry = require('../models/FinancialAuditEntry');
const { assertAiRequestNonFinancial, PaymentPolicyError } = require('../services/paymentPolicy');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test.beforeEach(async () => {
  await mongoose.connection.dropDatabase();
});

test('financial audit chain stays consistent across append operations', async () => {
  await appendFinancialAuditEntry({ eventType: 'tip.intent.created', payload: { amount: '1.00' } });
  await appendFinancialAuditEntry({ eventType: 'tip.intent.confirmed', payload: { txHash: '0x' + 'a'.repeat(64) } });
  const report = await verifyFinancialAuditChain();
  assert.equal(report.valid, true);
  assert.equal(report.count, 2);
});

test('tampered payload is detected during verification', async () => {
  await appendFinancialAuditEntry({ eventType: 'tip.intent.created', payload: { amount: '1.00' } });
  const row = await FinancialAuditEntry.findOne();
  await FinancialAuditEntry.updateOne({ _id: row._id }, { $set: { 'payload.amount': '9.99' } });
  const report = await verifyFinancialAuditChain();
  assert.equal(report.valid, false);
  assert.equal(report.reason, 'payload tampered');
});

test('payloadDigest is stable for key order', () => {
  const a = payloadDigest({ b: 1, a: 2 });
  const b = payloadDigest({ a: 2, b: 1 });
  assert.equal(a, b);
});

test('AI financial guard blocks transfer-like payloads', () => {
  assert.throws(
    () => assertAiRequestNonFinancial({ body: { topic: 'please sendtip to treasury now' } }),
    PaymentPolicyError,
  );
});