const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const User = require('../models/User');
const {
  isSubscriptionAuthorityEnabled,
  getSubscriptionEntitlement,
  listSubscriptionsForSubscriber,
  upsertSyntheticSubscription,
} = require('../services/subscriptionEntitlement');
const {
  syntheticSubscriptionsEnvironmentGate,
  logSyntheticSubscriptionMutation,
} = require('../middleware/syntheticSubscriptionsGate');
const { hasPlatformRole } = require('../services/platformAuthorization');

router.use(syntheticSubscriptionsEnvironmentGate);

const serializeTier = tier => ({
  id: tier._id.toString(),
  name: tier.name,
  price: tier.price,
  description: tier.description || '',
  benefits: tier.benefits || [],
  color: tier.color || 'gray',
  icon: tier.icon || 'star',
  isActive: tier.isActive !== false,
});

router.get('/status/:creatorId', optionalAuth, async (req, res) => {
  try {
    const creatorQuery = mongoose.isValidObjectId(req.params.creatorId)
      ? { _id: req.params.creatorId }
      : { username: String(req.params.creatorId).toLowerCase() };
    const creator = await User.findOne({ ...creatorQuery, isActive: { $ne: false } })
      .select('_id username displayName isCreator subscriptionTiers');
    if (!creator) {
      return res.status(404).json({ success: false, message: 'Creator not found' });
    }
    const viewerId = req.user?._id;
    const entitlement = viewerId
      ? await getSubscriptionEntitlement(viewerId, creator._id)
      : { authorityEnabled: isSubscriptionAuthorityEnabled(), active: false, status: null, tierId: null };
    const tiers = (creator.subscriptionTiers || []).filter(t => t.isActive !== false).map(serializeTier);
    res.json({
      success: true,
      data: {
        creatorId: creator._id.toString(),
        username: creator.username,
        authorityEnabled: isSubscriptionAuthorityEnabled(),
        syntheticOnly: true,
        realPaymentsEnabled: false,
        tiers,
        entitlement,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load subscription status' });
  }
});

router.get('/me', protect, async (req, res) => {
  try {
    const subscriptions = await listSubscriptionsForSubscriber(req.user._id);
    res.json({
      success: true,
      data: {
        authorityEnabled: isSubscriptionAuthorityEnabled(),
        syntheticOnly: true,
        subscriptions,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to load subscriptions' });
  }
});

router.post('/synthetic', protect, async (req, res) => {
  try {
    if (!isSubscriptionAuthorityEnabled()) {
      return res.status(403).json({
        success: false,
        code: 'SUBSCRIPTION_AUTHORITY_DISABLED',
        message: 'Subscription entitlements are not enabled in this environment',
      });
    }
    if (process.env.PAYMENT_EXECUTION_ENABLED === 'true' && req.body.paymentMethod) {
      return res.status(403).json({
        success: false,
        code: 'REAL_PAYMENT_BLOCKED',
        message: 'Paid subscription checkout is not available — use synthetic staging enrollment only',
      });
    }
    const action = req.body.action || 'subscribe';
    const creatorId = req.body.creatorId;
    if (!creatorId || !mongoose.isValidObjectId(creatorId)) {
      return res.status(400).json({ success: false, message: 'Valid creatorId required' });
    }
    if (creatorId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot subscribe to your own profile' });
    }
    let record;
    if (action === 'subscribe') {
      record = await upsertSyntheticSubscription({
        subscriberId: req.user._id,
        creatorId,
        tierId: req.body.tierId,
        status: 'active',
        syntheticScenario: req.body.scenario || 'user_initiated',
      });
    } else if (action === 'cancel') {
      record = await upsertSyntheticSubscription({
        subscriberId: req.user._id,
        creatorId,
        status: 'cancelled',
        expiresAt: new Date(),
        syntheticScenario: 'user_cancelled',
      });
    } else     if (action === 'revoke') {
      if (!await hasPlatformRole(req.user, 'admin')) {
        return res.status(403).json({
          success: false,
          code: 'REVOKE_ADMIN_ONLY',
          message: 'Revoke is reserved for platform operators',
        });
      }
      const targetSubscriberId = req.body.subscriberId || req.user._id;
      if (!mongoose.isValidObjectId(targetSubscriberId)) {
        return res.status(400).json({ success: false, message: 'Valid subscriberId required for revoke' });
      }
      record = await upsertSyntheticSubscription({
        subscriberId: targetSubscriberId,
        creatorId,
        status: 'revoked',
        expiresAt: new Date(),
        syntheticScenario: 'operator_revoked',
      });
    } else {
      return res.status(400).json({ success: false, message: 'Unsupported action' });
    }
    logSyntheticSubscriptionMutation(req, {
      action,
      creatorId,
      subscriberId: (record?.subscriber || req.user._id).toString(),
      status: record?.status,
      syntheticScenario: record?.syntheticScenario,
    });
    const entitlement = await getSubscriptionEntitlement(req.user._id, creatorId);
    res.json({ success: true, data: { record, entitlement } });
  } catch (error) {
    if (error.code === 'CREATOR_NOT_FOUND') {
      return res.status(404).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: 'Synthetic subscription update failed' });
  }
});

module.exports = router;