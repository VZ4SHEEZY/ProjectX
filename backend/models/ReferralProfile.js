'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  code: { type: String, required: true, unique: true, index: true },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  attributionCount: { type: Number, default: 0, min: 0 },
  dataSource: { type: String, default: 'live' },
}, { timestamps: true, collection: 'referral_profiles' });

module.exports = mongoose.model('ReferralProfile', schema);