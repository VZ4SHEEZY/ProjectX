'use strict';

const mongoose = require('mongoose');

const contributorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  points: { type: Number, default: 0 },
  lastAt: { type: Date, default: null },
  source: { type: String, enum: ['human', 'ai', 'system'], default: 'human' },
}, { _id: false });

const schema = new mongoose.Schema({
  objectiveId: { type: String, required: true, unique: true },
  factionKey: { type: String, required: true, index: true },
  title: { type: String, required: true, maxlength: 200 },
  narrative: { type: String, maxlength: 2000, default: '' },
  status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
  targetPoints: { type: Number, default: 100 },
  currentPoints: { type: Number, default: 0 },
  contributors: { type: [contributorSchema], default: [] },
  leaderAnnouncementRef: { type: String, default: null },
  simulated: { type: Boolean, default: true },
  startsAt: { type: Date, default: Date.now },
  endsAt: { type: Date, default: null },
}, { timestamps: true, strict: 'throw', collection: 'faction_collective_objectives' });

module.exports = mongoose.model('FactionCollectiveObjective', schema);