'use strict';

const ReferralProfile = require('../models/ReferralProfile');
const Tip = require('../models/Tip');
const { buildReferralCode, tierForAttributionCount, REFERRAL_TIERS } = require('./referralTiers');

function sumPlatformUnits(tips) {
  let total = 0n;
  for (const tip of tips) {
    try {
      total += BigInt(String(tip.platformAmount || '0').split('.')[0] || '0');
    } catch {
      // ignore malformed demo rows
    }
  }
  return total;
}

/** Read-only aggregate: confirmed tips from creators attributed to this referrer (no payout ledger). */
async function getReferredCreatorTipAggregate(referrerUserId) {
  const referred = await ReferralProfile.find({ referredBy: referrerUserId }).select('user').lean();
  const creatorIds = referred.map(row => row.user).filter(Boolean);
  if (!creatorIds.length) {
    return {
      referredCreators: 0,
      confirmedTips: 0,
      platformShareUnits: '0',
      platformShareLabel: '0 USDC (platform share, demo)',
      payoutsEnabled: false,
    };
  }
  const tips = await Tip.find({ creator: { $in: creatorIds }, txStatus: 'confirmed' })
    .select('platformAmount amountUnits')
    .lean();
  const platformUnits = sumPlatformUnits(tips);
  return {
    referredCreators: creatorIds.length,
    confirmedTips: tips.length,
    platformShareUnits: platformUnits.toString(),
    platformShareLabel: `${platformUnits.toString()} ${tips[0]?.amountUnits || 'USDC'} platform share (read-only)`,
    payoutsEnabled: false,
  };
}

async function ensureReferralProfile(user) {
  let profile = await ReferralProfile.findOne({ user: user._id });
  if (profile) return profile;
  let code = buildReferralCode({ faction: user.faction, username: user.username });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      profile = await ReferralProfile.create({
        user: user._id,
        code,
        attributionCount: 0,
        dataSource: 'live',
      });
      return profile;
    } catch (error) {
      if (error?.code !== 11000) throw error;
      code = buildReferralCode({ faction: user.faction, username: user.username });
    }
  }
  throw new Error('Referral code allocation failed');
}

async function getReferralSummary(user) {
  const profile = await ensureReferralProfile(user);
  const tier = tierForAttributionCount(profile.attributionCount);
  const referredActivity = await getReferredCreatorTipAggregate(user._id);
  return {
    code: profile.code,
    sharePath: `/signup?ref=${encodeURIComponent(profile.code)}`,
    attributions: profile.attributionCount,
    tier: tier.current,
    nextTier: tier.next,
    referredCreatorActivity: referredActivity,
    payoutsEnabled: false,
    disclaimer: 'Referral tiers accrue from verified platform revenue events only. No withdrawals or duplicate ledgers in staging demo.',
  };
}

function publicTierTable() {
  return REFERRAL_TIERS.map(t => ({
    ...t,
    note: `${t.platformCutSharePercent}% of platform treasury share (20% of eligible tx) at maturity — not creator tip principal.`,
  }));
}

module.exports = {
  ensureReferralProfile,
  getReferralSummary,
  publicTierTable,
  getReferredCreatorTipAggregate,
};