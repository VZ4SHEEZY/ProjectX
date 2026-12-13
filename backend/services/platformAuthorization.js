const PlatformRole = require('../models/PlatformRole');
const AuditLog = require('../models/AuditLog');
const { isPlatformOwnerUser } = require('../config/platformOwner');

const LEVEL = Object.freeze({ moderator: 1, admin: 2, platform_owner: 3 });

async function rolesFor(user) {
  if (!user?._id) return [];
  const roles = await PlatformRole.find({ user: user._id, state: 'active' }).select('role -_id').lean();
  return roles.map(entry => entry.role);
}

async function hasPlatformRole(user, minimumRole = 'admin') {
  if (!user?._id || !LEVEL[minimumRole]) return false;
  if (minimumRole === 'admin' || minimumRole === 'platform_owner') {
    return isPlatformOwnerUser(user);
  }
  if (isPlatformOwnerUser(user)) return true;
  const roles = await rolesFor(user);
  return roles.includes('moderator');
}

async function auditPlatformAction(user, action, details = {}, { session } = {}) {
  const roles = await rolesFor(user);
  const actorRole = isPlatformOwnerUser(user) ? 'platform_owner' : roles.includes('moderator') ? 'moderator' : 'moderator';
  const record = { admin: user._id, actorRole, action, targetType: details.targetType || null, targetId: details.targetId || null, details };
  return session ? (await AuditLog.create([record], { session }))[0] : AuditLog.create(record);
}

module.exports = { LEVEL, rolesFor, hasPlatformRole, auditPlatformAction };
