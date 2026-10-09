const { hasVerifiedAge } = require('../services/accessPolicy');

// These endpoints issue public media references. They must never store restricted
// content until both provider-backed verification and authorized delivery exist.
module.exports = function publicMediaUpload(req, res, next) {
  req.body ||= {};
  for (const field of ['isNSFW', 'isSensitive']) {
    const value = req.body[field];
    if (value === undefined) continue;
    const normalized = typeof value === 'string' ? value.trim().toLowerCase() : value;
    if (![true, false, 'true', 'false'].includes(normalized)) {
      return res.status(400).json({ success: false, code: 'INVALID_MEDIA_RESTRICTION', message: `Invalid ${field} flag.` });
    }
    req.body[field] = normalized === true || normalized === 'true';
  }
  if (req.body.isNSFW) {
    const verified = hasVerifiedAge(req.user);
    return res.status(403).json({
      success: false,
      code: verified ? 'RESTRICTED_MEDIA_DELIVERY_UNAVAILABLE' : 'AGE_VERIFICATION_REQUIRED',
      message: verified ? 'Restricted media delivery is unavailable.' : 'Provider-backed age verification is required for restricted media.',
      requiresAgeVerification: !verified
    });
  }
  // Ignoring these fields would upload gated content to public storage instead.
  if ((req.body.visibility !== undefined && req.body.visibility !== 'public') ||
      (req.body.monetizationType !== undefined && req.body.monetizationType !== 'free') ||
      req.body.accessRuleId !== undefined) {
    return res.status(403).json({ success: false, code: 'RESTRICTED_MEDIA_DELIVERY_UNAVAILABLE', message: 'These upload endpoints support public, free media only.' });
  }
  next();
};
