'use strict';

const ReferralProfile = require('../models/ReferralProfile');
const { buildReferralCode, tierForAttributionCount, REFERRAL_TIERS } = require('./referralTiers');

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
  return {
    code: profile.code,
    sharePath: `/signup?ref=${encodeURIComponent(profile.code)}`,
    attributions: profile.attributionCount,
    tier: tier.current,
    nextTier: tier.next,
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

module.exports = { ensureReferralProfile, getReferralSummary, publicTierTable };