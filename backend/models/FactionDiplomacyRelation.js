'use strict';

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  relationId: { type: String, required: true, unique: true },
  sourceFactionKey: { type: String, required: true },
  targetFactionKey: { type: String, required: true },
  kind: { type: String, enum: ['alliance', 'rivalry', 'neutral', 'trade_pact', 'cold_war'], required: true },
  visibility: { type: String, enum: ['public', 'authenticated'], default: 'public' },
  strength: { type: Number, min: -1, max: 1, default: 0 },
  narrative: { type: String, default: '' },
  origin: { type: String, enum: ['canonical_seed', 'outrider_signal', 'admin'], default: 'canonical_seed' },
  combatImplications: { type: Boolean, default: false },
}, { timestamps: true, strict: 'throw', collection: 'faction_diplomacy_relations' });

schema.index({ sourceFactionKey: 1, targetFactionKey: 1 }, { unique: true });
schema.index({ targetFactionKey: 1, sourceFactionKey: 1 });

module.exports = mongoose.model('FactionDiplomacyRelation', schema);