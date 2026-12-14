'use strict';

const express = require('express');
const { protect } = require('../middleware/auth');
const { getReferralSummary, publicTierTable, ensureReferralProfile } = require('../services/referralEconomy');

const router = express.Router();

router.get('/tiers', (_req, res) => {
  res.json({ success: true, data: { tiers: publicTierTable(), payoutsEnabled: false } });
});

router.get('/me', protect, async (req, res, next) => {
  try {
    const data = await getReferralSummary(req.user);
    res.json({ success: true, data });
  } catch (error) { next(error); }
});

router.post('/code', protect, async (req, res, next) => {
  try {
    const profile = await ensureReferralProfile(req.user);
    res.status(200).json({ success: true, data: { code: profile.code } });
  } catch (error) { next(error); }
});

module.exports = router;