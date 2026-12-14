'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  seasonId: { type: String, required: true, unique: true },
  phase: { type: String, enum: ['preview', 'active', 'archived'], default: 'preview' },
  status: { type: String, enum: ['active', 'archived'], default: 'active' },
  combatEnabled: { type: Boolean, default: false },
  scoringSource: { type: String, default: 'progression_projection' },
  label: { type: String, required: true },
  rules: { type: [String], default: [] },
  weekLabels: { type: [String], default: [] },
  weekLengthDays: { type: Number, default: 7 },
  rulesVersion: { type: String, default: '' },
  blueprintRefs: { type: [String], default: [] },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  nextGate: { type: String, default: '' },
  dataSource: { type: String, default: 'staging_demonstration' },
}, { timestamps: true, collection: 'faction_war_seasons' });

schema.index({ status: 1, phase: 1 });

module.exports = mongoose.model('FactionWarSeason', schema);