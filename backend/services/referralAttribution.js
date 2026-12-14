'use strict';

const ReferralProfile = require('../models/ReferralProfile');
const { ensureReferralProfile } = require('./referralEconomy');

async function attributeSignupReferral(newUser, referralCode) {
  const code = String(referralCode || '').trim();
  if (!code) return { attributed: false };
  const referrer = await ReferralProfile.findOne({ code });
  if (!referrer) return { attributed: false, reason: 'invalid_code' };
  if (String(referrer.user) === String(newUser._id)) return { attributed: false, reason: 'self_referral' };
  const profile = await ensureReferralProfile(newUser);
  if (profile.referredBy) return { attributed: false, reason: 'already_attributed' };
  await ReferralProfile.updateOne({ user: newUser._id }, { $set: { referredBy: referrer.user } });
  await ReferralProfile.updateOne({ _id: referrer._id }, { $inc: { attributionCount: 1 } });
  return { attributed: true, referrerUserId: String(referrer.user) };
}

module.exports = { attributeSignupReferral };