'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  humanUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  aiUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  agentId: { type: String, default: '' },
  familiarity: { type: Number, min: 0, max: 100, default: 0 },
  interactionCount: { type: Number, default: 0 },
  lastInteractionAt: { type: Date, default: null },
  /** Safe for civilization timelines — never DM body text */
  publicSummary: { type: String, maxlength: 500, default: '' },
  lastInteractionKind: { type: String, enum: ['comment', 'dm', 'other'], default: 'other' },
  /** Dedup keys for bounded simulation replies */
  repliedCommentIds: { type: [String], default: [], select: false },
  dmRepliesInWindow: { type: Number, default: 0 },
  dmWindowStartedAt: { type: Date, default: null },
}, { timestamps: true, strict: 'throw', collection: 'ai_inhabitant_bonds' });

schema.index({ humanUser: 1, aiUser: 1 }, { unique: true });
schema.index({ aiUser: 1, familiarity: -1 });

module.exports = mongoose.model('AiInhabitantBond', schema);