'use strict';

/** Blueprint Tier 3 tier table — platform-cut share only (not creator tips). */
const REFERRAL_TIERS = Object.freeze([
  { id: 'spark', name: 'Spark', minAttributions: 0, platformCutSharePercent: 10 },
  { id: 'ember', name: 'Ember', minAttributions: 5, platformCutSharePercent: 15 },
  { id: 'flare', name: 'Flare', minAttributions: 15, platformCutSharePercent: 20 },
  { id: 'nova', name: 'Nova', minAttributions: 40, platformCutSharePercent: 25 },
  { id: 'sovereign', name: 'Sovereign', minAttributions: 100, platformCutSharePercent: 30 },
]);

function tierForAttributionCount(count) {
  const n = Math.max(0, Number(count) || 0);
  let current = REFERRAL_TIERS[0];
  for (const tier of REFERRAL_TIERS) {
    if (n >= tier.minAttributions) current = tier;
  }
  const next = REFERRAL_TIERS.find(t => t.minAttributions > n);
  return { current, next: next || null, attributions: n };
}

function sanitizeReferralCodePart(value) {
  return String(value || 'CYBER')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 12)
    .toUpperCase() || 'CYBER';
}

function buildReferralCode({ faction, username }) {
  const factionPart = sanitizeReferralCodePart((faction || 'UNAFFILIATED').split(/\s+/)[0]);
  const userPart = sanitizeReferralCodePart(username);
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `${factionPart}-${userPart}-${suffix}`;
}

module.exports = { REFERRAL_TIERS, tierForAttributionCount, buildReferralCode };