const mongoose = require('mongoose');

const profileLayoutSchema = new mongoose.Schema({
  profile: { type: mongoose.Schema.Types.ObjectId, ref: 'Profile', required: true, unique: true },
  theme: {
    primaryColor: String, secondaryColor: String, accentColor: String,
    backgroundColor: String, fontFamily: String, fontSize: String,
    animations: Boolean, glowEffects: Boolean, scanlines: Boolean,
    backgroundImage: String, backgroundVideo: String, cursorEffect: String, layoutStyle: String,
    borderStyle: String, borderRadius: String, spacing: String, effectIntensity: String
  },
  factionStarterTheme: { type: String, enum: ['full', 'partial', 'off'], default: 'full' },
  visualIdentity: {
    motif: String,
    surface: String,
    silhouette: String,
    rhythm: String,
  },
  progressionCosmetics: {
    activeBadgeId: { type: String, default: null },
    accentSource: { type: String, enum: ['off', 'progression', 'apex'], default: 'off' },
    spotlightDimension: { type: String, default: null },
    auraEnabled: { type: Boolean, default: false },
  },
  dripCosmetics: {
    defaultDripStyleId: { type: String, default: null },
  },
  version: { type: Number, default: 1 },
  migrationRunId: { type: String, index: true },
  sourceLegacyId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('ProfileLayout', profileLayoutSchema);
