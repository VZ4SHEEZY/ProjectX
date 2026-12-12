'use strict';

const crypto = require('crypto');
const mongoose = require('mongoose');
const FinancialAuditEntry = require('../models/FinancialAuditEntry');

const GENESIS_DIGEST = '0x' + '0'.repeat(64);
const CRYPTO_PROFILE = process.env.FINANCIAL_AUDIT_CRYPTO_PROFILE || 'sha256-v1';

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
}

function digestParts(parts) {
  return crypto.createHash('sha256').update(parts.join('|'), 'utf8').digest('hex');
}

function payloadDigest(payload) {
  return '0x' + digestParts([CRYPTO_PROFILE, stableStringify(payload)]);
}

function entryDigest({ sequence, eventType, payloadDigest: pd, prevDigest, createdAt }) {
  return '0x' + digestParts([String(sequence), eventType, pd, prevDigest, createdAt.toISOString(), CRYPTO_PROFILE]);
}

async function appendFinancialAuditEntry({ eventType, actorId, tipId, chainId, payload }) {
  const safePayload = payload && typeof payload === 'object' ? payload : {};
  const pd = payloadDigest(safePayload);
  const createdAt = new Date();

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const last = await FinancialAuditEntry.findOne().sort({ sequence: -1 }).select('sequence entryDigest').lean();
    const sequence = (last?.sequence || 0) + 1;
    const prevDigest = last?.entryDigest || GENESIS_DIGEST;
    const digest = entryDigest({ sequence, eventType, payloadDigest: pd, prevDigest, createdAt });

    try {
      const doc = await FinancialAuditEntry.create({
        sequence,
        eventType,
        actorId: actorId || undefined,
        tipId: tipId || undefined,
        chainId,
        payload: safePayload,
        payloadDigest: pd,
        prevDigest,
        entryDigest: digest,
        cryptoProfile: CRYPTO_PROFILE,
        createdAt,
      });
      return doc;
    } catch (error) {
      if (error.code === 11000) continue;
      throw error;
    }
  }
  throw new Error('Unable to append financial audit entry');
}

async function verifyFinancialAuditChain({ limit = 5000 } = {}) {
  const entries = await FinancialAuditEntry.find().sort({ sequence: 1 }).limit(limit).lean();
  let expectedPrev = GENESIS_DIGEST;
  for (const row of entries) {
    if (row.prevDigest !== expectedPrev) {
      return { valid: false, brokenAtSequence: row.sequence, reason: 'prevDigest mismatch' };
    }
    const expected = entryDigest({
      sequence: row.sequence,
      eventType: row.eventType,
      payloadDigest: row.payloadDigest,
      prevDigest: row.prevDigest,
      createdAt: row.createdAt,
    });
    if (expected !== row.entryDigest) {
      return { valid: false, brokenAtSequence: row.sequence, reason: 'entryDigest mismatch' };
    }
    const pd = payloadDigest(row.payload);
    if (pd !== row.payloadDigest) {
      return { valid: false, brokenAtSequence: row.sequence, reason: 'payload tampered' };
    }
    expectedPrev = row.entryDigest;
  }
  return { valid: true, count: entries.length, headDigest: expectedPrev };
}

function actorObjectId(id) {
  if (!id) return undefined;
  if (id instanceof mongoose.Types.ObjectId) return id;
  return mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : undefined;
}

module.exports = {
  GENESIS_DIGEST,
  CRYPTO_PROFILE,
  payloadDigest,
  appendFinancialAuditEntry,
  verifyFinancialAuditChain,
  actorObjectId,
};