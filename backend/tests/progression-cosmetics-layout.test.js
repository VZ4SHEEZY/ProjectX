'use strict';

process.env.USER_FACING_PROGRESSION_ENABLED = 'true';
process.env.VITE_USER_FACING_PROGRESSION_ENABLED = 'true';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Profile = require('../models/Profile');
const ProfileLayout = require('../models/ProfileLayout');
const ProgressionProjection = require('../models/ProgressionProjection');
const {
  validateProgressionCosmeticsShape,
  authorizeProgressionCosmetics,
} = require('../services/progressionCosmeticsValidation');
const { validateLayoutUpdate } = require('../services/profileValidation');

let mongod;

function personalProjection(subjectId, contribution) {
  return {
    scope: 'personal',
    subjectId: String(subjectId),
    projectionContextId: 'cosmetics-test',
    policyId: 'test-policy',
    policyVersion: '1',
    policyArtifactDigest: 'sha256:' + 'a'.repeat(64),
    evaluationGeneration: 'test-gen',
    projectionContext: {},
    rebuiltAt: new Date(),
    checkpoint: { contribution, specialties: { social: 4, creation: 2, community: 3 } },
  };
}

test.before(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('layout update accepts progressionCosmetics shape', () => {
  const result = validateLayoutUpdate({
    progressionCosmetics: {
      activeBadgeId: 'signal_mark',
      accentSource: 'progression',
      spotlightDimension: 'social',
      auraEnabled: true,
    },
  });
  assert.equal(result.error, undefined);
  assert.equal(result.update.progressionCosmetics.activeBadgeId, 'signal_mark');
});

test('authorize strips cosmetics the user has not unlocked', async () => {
  const user = await User.create({ username: 'cosmetic_qa', email: 'cosmetic_qa@test.invalid', password: 'test-pass-123' });
  await Profile.create({ user: user._id, source: 'native' });
  await ProgressionProjection.create(personalProjection(user._id, 820));

  const authorized = await authorizeProgressionCosmetics(String(user._id), {
    activeBadgeId: 'signal_mark',
    accentSource: 'progression',
    spotlightDimension: 'social',
    auraEnabled: true,
  });
  assert.equal(authorized.activeBadgeId, 'signal_mark');
  assert.equal(authorized.accentSource, 'progression');
  assert.equal(authorized.spotlightDimension, null);
  assert.equal(authorized.auraEnabled, false);
});

test('authorized cosmetics persist on ProfileLayout', async () => {
  const user = await User.create({ username: 'cosmetic_persist', email: 'cosmetic_persist@test.invalid', password: 'test-pass-123' });
  const profile = await Profile.create({ user: user._id, source: 'native' });
  await ProgressionProjection.create(personalProjection(user._id, 52000));
  const authorized = await authorizeProgressionCosmetics(String(user._id), {
    activeBadgeId: 'legend_mark',
    accentSource: 'apex',
    spotlightDimension: 'community',
    auraEnabled: false,
  });
  await ProfileLayout.create({ profile: profile._id, progressionCosmetics: authorized });
  const stored = await ProfileLayout.findOne({ profile: profile._id }).lean();
  assert.equal(stored.progressionCosmetics.activeBadgeId, 'legend_mark');
  assert.equal(stored.progressionCosmetics.spotlightDimension, 'community');
});