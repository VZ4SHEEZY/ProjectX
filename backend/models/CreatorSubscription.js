const mongoose = require('mongoose');

const creatorSubscriptionSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subscriber: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tierId: { type: mongoose.Schema.Types.ObjectId },
  tierName: { type: String, default: '' },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled', 'revoked'],
    required: true,
    index: true,
  },
  source: { type: String, enum: ['synthetic', 'payment'], default: 'synthetic' },
  expiresAt: { type: Date },
  cancelledAt: { type: Date },
  revokedAt: { type: Date },
  syntheticScenario: { type: String, default: '' },
}, { timestamps: true });

creatorSubscriptionSchema.index({ subscriber: 1, creator: 1 }, { unique: true });
creatorSubscriptionSchema.index({ creator: 1, status: 1, expiresAt: 1 });

module.exports = mongoose.model('CreatorSubscription', creatorSubscriptionSchema);