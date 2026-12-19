'use strict';

const { UNLOCKS, DIMENSIONS } = require('../progression/product/config');
const { getUserProgression } = require('../progression/product/read-service');

const BADGE_IDS = new Set(['signal_mark', 'legend_mark', 'apex_signature']);
const DIMENSION_KEYS = new Set(DIMENSIONS.map(([key]) => key));

const DEFAULT_COSMETICS = Object.freeze({
  activeBadgeId: null,
  accentSource: 'off',
  spotlightDimension: null,
  auraEnabled: false,
});

function validateProgressionCosmeticsShape(body) {
  if (body === undefined) return { update: undefined };
  if (body === null) return { update: { ...DEFAULT_COSMETICS } };
  if (typeof body !== 'object' || Array.isArray(body)) return { error: 'progressionCosmetics must be an object' };
  const allowed = new Set(['activeBadgeId', 'accentSource', 'spotlightDimension', 'auraEnabled']);
  const unknown = Object.keys(body).filter(key => !allowed.has(key));
  if (unknown.length) return { error: `Unsupported progressionCosmetics fields: ${unknown.join(', ')}` };

  const update = { ...DEFAULT_COSMETICS };
  if (body.activeBadgeId != null && body.activeBadgeId !== '') {
    if (typeof body.activeBadgeId !== 'string' || !BADGE_IDS.has(body.activeBadgeId)) {
      return { error: 'activeBadgeId is not an allowed badge' };
    }
    update.activeBadgeId = body.activeBadgeId;
  }
  if (body.accentSource !== undefined) {
    if (!['off', 'progression', 'apex'].includes(body.accentSource)) return { error: 'Invalid accentSource' };
    update.accentSource = body.accentSource;
  }
  if (body.spotlightDimension != null && body.spotlightDimension !== '') {
    if (typeof body.spotlightDimension !== 'string' || !DIMENSION_KEYS.has(body.spotlightDimension)) {
      return { error: 'spotlightDimension is not a valid dimension key' };
    }
    update.spotlightDimension = body.spotlightDimension;
  }
  if (body.auraEnabled !== undefined) {
    if (typeof body.auraEnabled !== 'boolean') return { error: 'auraEnabled must be boolean' };
    update.auraEnabled = body.auraEnabled;
  }
  return { update };
}

async function unlockedIdsForUser(userId) {
  if (process.env.USER_FACING_PROGRESSION_ENABLED !== 'true') return new Set();
  const view = await getUserProgression(userId);
  if (!view || view.projectionState !== 'available') return new Set();
  return new Set((view.unlocks?.unlocked || []).map(item => item.id));
}

async function authorizeProgressionCosmetics(userId, update) {
  if (!update) return undefined;
  const unlocked = await unlockedIdsForUser(userId);
  const sanitized = { ...DEFAULT_COSMETICS };

  if (update.activeBadgeId && unlocked.has(update.activeBadgeId)) {
    sanitized.activeBadgeId = update.activeBadgeId;
  }
  if (update.accentSource === 'progression' && unlocked.has('profile_accent')) {
    sanitized.accentSource = 'progression';
  } else if (update.accentSource === 'apex' && unlocked.has('apex_signature')) {
    sanitized.accentSource = 'apex';
  }
  if (update.spotlightDimension && unlocked.has('dimension_spotlight') && DIMENSION_KEYS.has(update.spotlightDimension)) {
    sanitized.spotlightDimension = update.spotlightDimension;
  }
  if (update.auraEnabled && unlocked.has('signal_aura')) {
    sanitized.auraEnabled = true;
  }
  return sanitized;
}

function unlockCatalogForPresentation() {
  return UNLOCKS.map(item => ({
    id: item.id,
    level: item.level,
    type: item.type,
    name: item.name,
    description: item.description,
  }));
}

module.exports = {
  DEFAULT_COSMETICS,
  validateProgressionCosmeticsShape,
  authorizeProgressionCosmetics,
  unlockCatalogForPresentation,
  unlockedIdsForUser,
};