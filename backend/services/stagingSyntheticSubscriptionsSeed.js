'use strict';

const User = require('../models/User');
const CreatorSubscription = require('../models/CreatorSubscription');
const { isSubscriptionAuthorityEnabled, upsertSyntheticSubscription } = require('./subscriptionEntitlement');

const GOLD_TIERS = [
  {
    name: 'Archive Patron',
    price: 4.99,
    description: 'Unlock the patron gallery and subscriber drops on staging.',
    benefits: ['Patron gallery module', 'Exclusive media signals', 'Early drop previews'],
    color: 'yellow',
    icon: 'crown',
    isActive: true,
  },
  {
    name: 'Inner Circle',
    price: 12.99,
    description: 'Higher tier for staging entitlement matrix tests.',
    benefits: ['Everything in Archive Patron', 'Tier-gated experiments'],
    color: 'purple',
    icon: 'star',
    isActive: true,
  },
];

async function ensureGoldArchiveTiers() {
  const gold = await User.findOne({ username: 'pw_gold_archive' });
  if (!gold) return null;
  if (!gold.subscriptionTiers?.length) {
    gold.subscriptionTiers = GOLD_TIERS;
    await gold.save();
  }
  return gold;
}

async function upsertPatronUser(username, displayName, password) {
  const email = `${username}@demo.cyberdope.staging`;
  const fields = {
    displayName,
    bio: 'Staging patron persona for synthetic subscription authorization tests.',
    faction: 'Gold Syndicate',
    isAgeVerified: true,
    isStagingDemo: true,
    stagingDemoDataset: 'personal_worlds_showcase',
    profilePrivacy: 'public',
  };
  let user = await User.findOne({ username });
  if (user) {
    Object.assign(user, fields);
    if (password) user.password = password;
    await user.save();
  } else {
    user = await User.create({ username, email, password: password || `pw-seed-personal_worlds_showcase`, ...fields });
  }
  return user;
}

async function seedSyntheticSubscriptionMatrix(options = {}) {
  if (!isSubscriptionAuthorityEnabled()) {
    return { ok: true, skipped: true, reason: 'SYNTHETIC_SUBSCRIPTIONS_ENABLED is false' };
  }
  const password = options.password || 'pw-seed-personal_worlds_showcase';
  const gold = await ensureGoldArchiveTiers();
  if (!gold) return { ok: false, error: 'pw_gold_archive missing — run personal worlds seed first' };

  const patronActive = await upsertPatronUser('pw_patron_alec', 'Alec // Active Patron', password);
  const patronExpired = await upsertPatronUser('pw_patron_expired', 'Mira // Expired Patron', password);
  const patronCancelled = await upsertPatronUser('pw_patron_cancelled', 'Juno // Cancelled Patron', password);
  const patronRevoked = await upsertPatronUser('pw_patron_revoked', 'Kai // Revoked Patron', password);

  const tierId = gold.subscriptionTiers[0]._id;
  const past = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const future = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  await upsertSyntheticSubscription({
    subscriberId: patronActive._id,
    creatorId: gold._id,
    tierId,
    status: 'active',
    expiresAt: future,
    syntheticScenario: 'matrix_active',
  });
  await upsertSyntheticSubscription({
    subscriberId: patronExpired._id,
    creatorId: gold._id,
    tierId,
    status: 'expired',
    expiresAt: past,
    syntheticScenario: 'matrix_expired',
  });
  await upsertSyntheticSubscription({
    subscriberId: patronCancelled._id,
    creatorId: gold._id,
    tierId,
    status: 'cancelled',
    expiresAt: past,
    syntheticScenario: 'matrix_cancelled',
  });
  await upsertSyntheticSubscription({
    subscriberId: patronRevoked._id,
    creatorId: gold._id,
    tierId,
    status: 'revoked',
    expiresAt: past,
    syntheticScenario: 'matrix_revoked',
  });

  return {
    ok: true,
    creator: gold.username,
    patrons: [
      { username: patronActive.username, scenario: 'active', unlocksPatronModule: true },
      { username: patronExpired.username, scenario: 'expired', unlocksPatronModule: false },
      { username: patronCancelled.username, scenario: 'cancelled', unlocksPatronModule: false },
      { username: patronRevoked.username, scenario: 'revoked', unlocksPatronModule: false },
    ],
  };
}

async function removeSyntheticSubscriptionsForQaUsers(userIds) {
  if (!userIds?.length) return 0;
  const res = await CreatorSubscription.deleteMany({
    $or: [{ subscriber: { $in: userIds } }, { creator: { $in: userIds } }],
  });
  return res.deletedCount || 0;
}

module.exports = {
  seedSyntheticSubscriptionMatrix,
  ensureGoldArchiveTiers,
  removeSyntheticSubscriptionsForQaUsers,
};