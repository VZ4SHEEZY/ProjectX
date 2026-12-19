'use strict';

const { STYLE_IDS, catalogEntry, coreStyleIds } = require('./dripStyleCatalog');
const { unlockedIdsForUser } = require('./progressionCosmeticsValidation');

const DEFAULT_DRIP_COSMETICS = Object.freeze({
  defaultDripStyleId: null,
});

function validateDripCosmeticsShape(body) {
  if (body === undefined) return { update: undefined };
  if (body === null) return { update: { ...DEFAULT_DRIP_COSMETICS } };
  if (typeof body !== 'object' || Array.isArray(body)) return { error: 'dripCosmetics must be an object' };
  const allowed = new Set(['defaultDripStyleId']);
  const unknown = Object.keys(body).filter(key => !allowed.has(key));
  if (unknown.length) return { error: `Unsupported dripCosmetics fields: ${unknown.join(', ')}` };

  const update = { ...DEFAULT_DRIP_COSMETICS };
  if (body.defaultDripStyleId != null && body.defaultDripStyleId !== '') {
    if (typeof body.defaultDripStyleId !== 'string' || !STYLE_IDS.has(body.defaultDripStyleId)) {
      return { error: 'defaultDripStyleId is not a catalog style id' };
    }
    update.defaultDripStyleId = body.defaultDripStyleId;
  }
  return { update };
}

async function isStyleAllowedForUser(userId, styleId) {
  if (!styleId || styleId === 'automatic') return true;
  if (!STYLE_IDS.has(styleId)) return false;
  const entry = catalogEntry(styleId);
  if (entry?.tier === 'core') return true;
  if (!entry?.progressionUnlockId) return true;
  const unlocked = await unlockedIdsForUser(userId);
  if (process.env.USER_FACING_PROGRESSION_ENABLED !== 'true') return false;
  return unlocked.has(entry.progressionUnlockId);
}

async function authorizeDripStyleId(userId, styleId) {
  if (styleId == null || styleId === '' || styleId === 'automatic') return null;
  if (!STYLE_IDS.has(styleId)) return null;
  const allowed = await isStyleAllowedForUser(userId, styleId);
  return allowed ? styleId : null;
}

async function authorizeDripCosmetics(userId, update) {
  if (!update) return undefined;
  const sanitized = { ...DEFAULT_DRIP_COSMETICS };
  if (update.defaultDripStyleId) {
    const ok = await authorizeDripStyleId(userId, update.defaultDripStyleId);
    if (ok) sanitized.defaultDripStyleId = ok;
  }
  return sanitized;
}

async function resolvePostDripStyleId(userId, requestedStyleId) {
  if (requestedStyleId) return authorizeDripStyleId(userId, requestedStyleId);
  const Profile = require('../models/Profile');
  const ProfileLayout = require('../models/ProfileLayout');
  const profile = await Profile.findOne({ user: userId }).select('_id').lean();
  if (!profile?._id) return null;
  const layout = await ProfileLayout.findOne({ profile: profile._id }).select('dripCosmetics').lean();
  const fallback = layout?.dripCosmetics?.defaultDripStyleId;
  if (!fallback) return null;
  return authorizeDripStyleId(userId, fallback);
}

async function catalogForUser(userId) {
  const unlocked = await unlockedIdsForUser(userId);
  const progressionOn = process.env.USER_FACING_PROGRESSION_ENABLED === 'true';
  const { presentationCatalog } = require('./dripStyleCatalog');
  return presentationCatalog().map(item => ({
    ...item,
    entitled:
      item.tier === 'core'
      || (progressionOn && item.progressionUnlockId && unlocked.has(item.progressionUnlockId)),
  }));
}

module.exports = {
  DEFAULT_DRIP_COSMETICS,
  validateDripCosmeticsShape,
  authorizeDripCosmetics,
  authorizeDripStyleId,
  isStyleAllowedForUser,
  resolvePostDripStyleId,
  catalogForUser,
  coreStyleIds,
};