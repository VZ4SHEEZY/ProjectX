'use strict';

const Tip = require('../models/Tip');

const DAY_MS = 24 * 60 * 60 * 1000;

function envBigInt(name, fallback) {
  try {
    const raw = process.env[name];
    if (raw === undefined || raw === '') return fallback;
    return BigInt(raw);
  } catch {
    return fallback;
  }
}

function envInt(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function isEmergencyFreeze() {
  return process.env.PAYMENT_EMERGENCY_FREEZE === 'true';
}

function isExecutionGateOpen() {
  return process.env.PAYMENT_EXECUTION_ENABLED === 'true' && !isEmergencyFreeze();
}

class PaymentPolicyError extends Error {
  constructor(message, code = 'PAYMENT_POLICY_BLOCKED') {
    super(message);
    this.name = 'PaymentPolicyError';
    this.code = code;
  }
}

/** AI routes must never initiate transfers, signing, or treasury actions. */
function assertAiRequestNonFinancial(req) {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const text = stableStringify(body).toLowerCase();
  const blocked = [
    'sendtip', 'transfer usdc', 'private key', 'seed phrase', 'tiprouter',
    'sign transaction', 'execute payment', 'drain wallet', 'approve(',
  ];
  if (blocked.some(term => text.includes(term))) {
    throw new PaymentPolicyError('AI financial automation is disabled', 'AI_FINANCIAL_BLOCKED');
  }
}

function stableStringify(value) {
  try { return JSON.stringify(value); } catch { return ''; }
}

async function assertTipperDailyLimits(userId, amountUnits) {
  if (isEmergencyFreeze()) throw new PaymentPolicyError('Payments are temporarily frozen', 'PAYMENT_FROZEN');
  if (process.env.PAYMENT_EXECUTION_ENABLED !== 'true') {
    throw new PaymentPolicyError('Payment execution is disabled', 'PAYMENT_DISABLED');
  }

  const maxIntents = envInt('PAYMENT_MAX_DAILY_INTENTS_PER_USER', 40);
  const maxUnits = envBigInt('PAYMENT_MAX_DAILY_USDC_UNITS_PER_USER', 10_000_000_000n); // 10,000 USDC
  const since = new Date(Date.now() - DAY_MS);

  const recent = await Tip.find({ sender: userId, createdAt: { $gte: since } }).select('amountUnits txStatus').lean();
  if (recent.length >= maxIntents) {
    throw new PaymentPolicyError('Daily tip intent limit reached', 'TIP_LIMIT_INTENTS');
  }
  const spent = recent.reduce((sum, row) => sum + BigInt(row.amountUnits || '0'), 0n);
  const next = spent + BigInt(amountUnits);
  if (next > maxUnits) {
    throw new PaymentPolicyError('Daily tip volume limit reached', 'TIP_LIMIT_VOLUME');
  }
}

module.exports = {
  PaymentPolicyError,
  isEmergencyFreeze,
  isExecutionGateOpen,
  assertAiRequestNonFinancial,
  assertTipperDailyLimits,
};