'use strict';

const mongoose = require('mongoose');
const CreatorSubscription = require('../models/CreatorSubscription');
const User = require('../models/User');

function isSubscriptionAuthorityEnabled(env = process.env) {
  if (env.NODE_ENV === 'production') return false;
  return env.SYNTHETIC_SUBSCRIPTIONS_ENABLED === 'true';
}

function isEntitlementActive(record, now = new Date()) {
  if (!record) return false;
  if (record.status !== 'active') return false;
  if (record.expiresAt && record.expiresAt <= now) return false;
  return true;
}

async function findSubscriptionRecord(subscriberId, creatorId) {
  if (!subscriberId || !creatorId) return null;
  if (mongoose.connection.readyState !== 1) return null;
  return CreatorSubscription.findOne({ subscriber: subscriberId, creator: creatorId }).lean();
}

async function hasActiveSubscription(subscriberId, creatorId) {
  if (!isSubscriptionAuthorityEnabled()) return false;
  const record = await findSubscriptionRecord(subscriberId, creatorId);
  return isEntitlementActive(record);
}

async function getSubscriptionEntitlement(subscriberId, creatorId) {
  if (!isSubscriptionAuthorityEnabled() || !subscriberId || !creatorId) {
    return { authorityEnabled: isSubscriptionAuthorityEnabled(), active: false, status: null, tierId: null };
  }
  const record = await findSubscriptionRecord(subscriberId, creatorId);
  const active = isEntitlementActive(record);
  return {
    authorityEnabled: true,
    active,
    status: record?.status || null,
    tierId: record?.tierId ? record.tierId.toString() : null,
    tierName: record?.tierName || null,
    expiresAt: record?.expiresAt || null,
    source: record?.source || null,
    syntheticScenario: record?.syntheticScenario || null,
  };
}

async function listSubscriptionsForSubscriber(subscriberId) {
  if (!subscriberId || mongoose.connection.readyState !== 1) return [];
  const rows = await CreatorSubscription.find({ subscriber: subscriberId })
    .sort({ updatedAt: -1 })
    .populate('creator', 'username displayName avatar isCreator')
    .lean();
  return rows.map(row => ({
    id: row._id.toString(),
    creator: row.creator,
    status: row.status,
    active: isEntitlementActive(row),
    tierId: row.tierId ? row.tierId.toString() : null,
    tierName: row.tierName,
    expiresAt: row.expiresAt,
    source: row.source,
    syntheticScenario: row.syntheticScenario,
  }));
}

async function upsertSyntheticSubscription({
  subscriberId,
  creatorId,
  tierId,
  status = 'active',
  expiresAt,
  syntheticScenario = '',
}) {
  if (!isSubscriptionAuthorityEnabled()) {
    const error = new Error('Synthetic subscription authority is disabled');
    error.code = 'SUBSCRIPTION_AUTHORITY_DISABLED';
    throw error;
  }
  const creator = await User.findById(creatorId).select('subscriptionTiers isCreator');
  if (!creator?.isCreator) {
    const error = new Error('Creator not found');
    error.code = 'CREATOR_NOT_FOUND';
    throw error;
  }
  const tiers = creator.subscriptionTiers || [];
  let tier = null;
  if (tierId) {
    tier = tiers.find(t => t._id.toString() === tierId.toString());
  }
  if (!tier && tiers.length) tier = tiers.find(t => t.isActive !== false) || tiers[0];
  const now = new Date();
  const patch = {
    creator: creatorId,
    subscriber: subscriberId,
    tierId: tier?._id || null,
    tierName: tier?.name || '',
    status,
    source: 'synthetic',
    syntheticScenario,
    cancelledAt: status === 'cancelled' ? now : null,
    revokedAt: status === 'revoked' ? now : null,
    expiresAt: expiresAt || (status === 'active' ? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) : now),
  };
  return CreatorSubscription.findOneAndUpdate(
    { subscriber: subscriberId, creator: creatorId },
    { $set: patch },
    { upsert: true, new: true },
  ).lean();
}

module.exports = {
  isSubscriptionAuthorityEnabled,
  isEntitlementActive,
  hasActiveSubscription,
  getSubscriptionEntitlement,
  listSubscriptionsForSubscriber,
  upsertSyntheticSubscription,
  findSubscriptionRecord,
};