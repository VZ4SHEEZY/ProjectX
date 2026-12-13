'use strict';

const mongoose = require('mongoose');

/** Canonical production platform owner (vz4sheezy). Override only in tests via PLATFORM_OWNER_USER_ID. */
const DEFAULT_PLATFORM_OWNER_USER_ID = '69c03c1f50bf927b744dd5d9';

function platformOwnerUserId(env = process.env) {
  const configured = env.PLATFORM_OWNER_USER_ID;
  if (configured && mongoose.isValidObjectId(configured)) return String(configured);
  return DEFAULT_PLATFORM_OWNER_USER_ID;
}

function isPlatformOwnerId(userId, env = process.env) {
  if (userId == null) return false;
  return String(userId) === platformOwnerUserId(env);
}

function isPlatformOwnerUser(user, env = process.env) {
  return isPlatformOwnerId(user?._id ?? user?.id, env);
}

module.exports = {
  DEFAULT_PLATFORM_OWNER_USER_ID,
  platformOwnerUserId,
  isPlatformOwnerId,
  isPlatformOwnerUser,
};