'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  seasonId: { type: String, required: true, index: true },
  weekIndex: { type: Number, required: true, min: 1 },
  factionKey: { type: String, required: true },
  totalPoints: { type: Number, default: 0 },
  activityBreakdown: {
    progression_checkpoint: { type: Number, default: 0 },
    faction_post: { type: Number, default: 0 },
    economy_support_final: { type: Number, default: 0 },
    cross_faction_viral: { type: Number, default: 0 },
    territory_checkin: { type: Number, default: 0 },
    outrider_signal: { type: Number, default: 0 },
    referral_commission: { type: Number, default: 0 },
  },
  dataSource: { type: String, default: 'staging_demonstration' },
}, { timestamps: true, collection: 'faction_war_week_standings' });

schema.index({ seasonId: 1, weekIndex: 1, factionKey: 1 }, { unique: true });

module.exports = mongoose.model('FactionWarWeekStanding', schema);