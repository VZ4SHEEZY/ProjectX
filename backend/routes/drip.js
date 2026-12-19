'use strict';

const express = require('express');
const router = express.Router();
const { optionalAuth, protect } = require('../middleware/auth');
const { catalogForUser } = require('../services/dripCosmeticsValidation');
const { presentationCatalog } = require('../services/dripStyleCatalog');

router.get('/catalog', optionalAuth, async (req, res, next) => {
  try {
    const data = req.user?._id
      ? await catalogForUser(req.user._id)
      : presentationCatalog().map(item => ({ ...item, entitled: item.tier === 'core' }));
    res.json({
      success: true,
      data,
      disclaimer: 'Drip styles are presentation-only. Purchased packs are not activated on staging.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/catalog/me', protect, async (req, res, next) => {
  try {
    res.json({ success: true, data: await catalogForUser(req.user._id) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;