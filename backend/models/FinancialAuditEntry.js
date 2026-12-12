const mongoose = require('mongoose');

/**
 * Append-only tamper-evident financial audit log (payments rail only).
 * Distinct from moderation AuditLog and progression shadow ledger.
 */
const financialAuditEntrySchema = new mongoose.Schema({
  sequence: { type: Number, required: true, unique: true, index: true },
  eventType: {
    type: String,
    required: true,
    enum: [
      'tip.intent.created',
      'tip.intent.confirmed',
      'tip.intent.failed',
      'tip.intent.expired',
      'payment.execution.disabled',
      'payment.emergency.freeze',
    ],
  },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  tipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Tip', index: true },
  chainId: { type: Number },
  environment: { type: String, default: () => process.env.NODE_ENV || 'development' },
  payload: { type: mongoose.Schema.Types.Mixed, required: true },
  payloadDigest: { type: String, required: true },
  prevDigest: { type: String, required: true },
  entryDigest: { type: String, required: true, unique: true },
  cryptoProfile: { type: String, default: 'sha256-v1' },
  createdAt: { type: Date, default: Date.now, immutable: true },
}, { timestamps: false });

financialAuditEntrySchema.index({ eventType: 1, createdAt: -1 });

module.exports = mongoose.model('FinancialAuditEntry', financialAuditEntrySchema);