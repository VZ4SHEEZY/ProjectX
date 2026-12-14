'use strict';

const crypto = require('crypto');
const validator = require('validator');
const mongoose = require('mongoose');
const User = require('../models/User');
const PlatformRole = require('../models/PlatformRole');
const Profile = require('../models/Profile');
const { platformOwnerUserId } = require('../config/platformOwner');

const OWNER_USERNAME = 'vz4sheezy';

async function revokeNonOwnerAdministrativePrivileges(ownerId) {
  const owner = String(ownerId);
  const clearedUsers = await User.updateMany(
    { _id: { $ne: owner }, isAdmin: true },
    { $set: { isAdmin: false }, $unset: { adminSince: '' } },
  );
  const clearedRoles = await PlatformRole.updateMany(
    { user: { $ne: owner }, role: { $in: ['admin', 'platform_owner'] }, state: 'active' },
    { $set: { state: 'revoked' } },
  );
  return { usersDemoted: clearedUsers.modifiedCount, rolesRevoked: clearedRoles.modifiedCount };
}

async function ensureOwnerRole(ownerId) {
  const id = new mongoose.Types.ObjectId(String(ownerId));
  await PlatformRole.findOneAndUpdate(
    { user: id, role: 'platform_owner' },
    {
      $set: {
        user: id,
        role: 'platform_owner',
        state: 'active',
        grantedAt: new Date(),
        source: 'native',
        reasonCode: 'canonical_platform_owner',
      },
    },
    { upsert: true },
  );
  await PlatformRole.updateMany(
    { user: { $ne: id }, role: 'platform_owner', state: 'active' },
    { $set: { state: 'revoked' } },
  );
}

async function bootstrapStagingPlatformOwner(options = {}) {
  if (process.env.NODE_ENV === 'production') {
    return { ok: false, error: 'STAGING_BOOTSTRAP_FORBIDDEN_ON_PRODUCTION' };
  }

  const ownerId = platformOwnerUserId();
  const revocation = await revokeNonOwnerAdministrativePrivileges(ownerId);

  const ownerObjectId = new mongoose.Types.ObjectId(String(ownerId));
  const usernameConflict = await User.findOne({ username: OWNER_USERNAME, _id: { $ne: ownerObjectId } }).select('_id').lean();
  if (usernameConflict) {
    await User.updateOne(
      { _id: usernameConflict._id },
      { $set: { username: `${OWNER_USERNAME}_relocated_${usernameConflict._id.toString().slice(-6)}` } },
    );
  }

  let user = await User.findById(ownerObjectId);
  const created = !user;
  const password = options.password || (created && !options.passwordHash ? crypto.randomBytes(18).toString('base64url') : null);

  if (!user) {
    user = new User({
      _id: ownerObjectId,
      username: OWNER_USERNAME,
      email: options.email || `${OWNER_USERNAME}@cyberdope.owner`,
      password: password || crypto.randomBytes(18).toString('base64url'),
      displayName: options.displayName || 'VZ4SHEEZY',
      faction: 'Unaffiliated',
      isAgeVerified: true,
      isActive: true,
      adminSince: new Date(),
    });
    await user.save();
  } else {
    user.username = OWNER_USERNAME;
    user.isActive = true;
    if (options.email && validator.isEmail(String(options.email))) {
      user.email = validator.normalizeEmail(String(options.email), { gmail_remove_dots: false }) || String(options.email).toLowerCase();
    }
    if (password) user.password = password;
    await user.save();
  }

  if (options.passwordHash && String(options.passwordHash).startsWith('$2')) {
    await User.collection.updateOne({ _id: ownerObjectId }, { $set: { password: options.passwordHash } });
  }

  await ensureOwnerRole(ownerObjectId);

  const profile = await Profile.findOne({ user: ownerObjectId });
  if (!profile) {
    await Profile.create({
      user: ownerObjectId,
      displayName: user.displayName || 'VZ4SHEEZY',
      bio: options.bio || 'Platform owner — staging mirror of canonical CyberDope administrator account.',
      avatar: user.avatar,
      privacy: 'public',
      source: 'native',
    });
  }

  const ownerAfter = await User.findById(ownerObjectId).select('username isAdmin adminSince email').lean();
  return {
    ok: true,
    owner: { id: String(ownerObjectId), username: ownerAfter.username, isAdmin: ownerAfter.isAdmin === true },
    created,
    revocation,
    credentials: password ? { username: OWNER_USERNAME, email: user.email, password } : undefined,
    note: 'Administrative authority is bound to immutable user id; production credentials were not modified.',
  };
}

module.exports = { bootstrapStagingPlatformOwner, revokeNonOwnerAdministrativePrivileges, ensureOwnerRole };