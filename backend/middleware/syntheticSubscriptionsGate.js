'use strict';

const observability = require('../services/observability');

function syntheticSubscriptionsEnvironmentGate(req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  next();
}

function logSyntheticSubscriptionMutation(req, payload) {
  observability.write('info', 'synthetic_subscription_mutation', {
    requestId: req.id,
    actorId: req.user?._id?.toString?.(),
    ...payload,
  });
}

module.exports = { syntheticSubscriptionsEnvironmentGate, logSyntheticSubscriptionMutation };