const express = require('express');
const axios = require('axios');
const cloudinary = require('cloudinary').v2;
const Asset = require('../models/MediaAsset');
const User = require('../models/User');
const Post = require('../models/Post');
const { protect, optionalAuth } = require('../middleware/auth');
const { canViewPost, canViewProfile } = require('../services/accessPolicy');
const { isConfigured } = require('../services/mediaStorage');
const managed = require('../services/managedMedia');
const router = express.Router();
router.param('assetId', (req, res, next, id) => /^[a-f0-9]{24}$/.test(id) ? next() : res.status(400).json({ success: false, code: 'INVALID_MEDIA_REFERENCE' }));
async function deliver(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const asset = await Asset.findById(req.params.assetId).select('+publicId');
    if (!asset || asset.status !== 'ready') return res.status(404).json({ success: false, code: 'MEDIA_NOT_FOUND' });
    const owner = await User.findById(asset.owner);
    if (!owner || owner.isActive === false) return res.status(404).json({ success: false, code: 'MEDIA_NOT_FOUND' });
    let allowed;
    if (asset.kind === 'voice') {
      const message = await require('../models/VoiceMessage').findOne({ storageKey: String(asset._id) });
      const viewer = String(req.user?._id);
      allowed = message && [String(message.sender), String(message.recipient)].includes(viewer) && !await require('../services/relationshipPolicy').isBlockedEitherWay(viewer, String(asset.owner));
    } else if (asset.post) {
      const post = await Post.findById(asset.post);
      if (!post) return res.status(404).json({ success: false, code: 'MEDIA_NOT_FOUND' });
      allowed = post && (await canViewPost(req.user, post, owner)).allowed;
    } else if (asset.kind === 'avatar') allowed = true; // Avatars are existing public identity fields.
    else if (asset.kind === 'banner') allowed = (await canViewProfile(req.user, owner)).allowed;
    else allowed = String(req.user?._id) === String(asset.owner);
    if (!allowed) return res.status(403).json({ success: false, code: 'MEDIA_ACCESS_DENIED' });
    if (!isConfigured()) return res.status(503).json({ success: false, code: 'MEDIA_STORAGE_UNAVAILABLE' });
    if (req.params.variant && asset.kind !== 'video') return res.status(404).json({ success: false, code: 'MEDIA_NOT_FOUND' });
    const url = cloudinary.url(asset.publicId, { secure: true, resource_type: asset.resourceType, type: 'authenticated', sign_url: true,
      ...(req.params.variant ? { format: 'jpg', transformation: [{ start_offset: '0', width: 400, height: 600, crop: 'fill' }] } : {}) });
    if (new URL(url).origin !== 'https://res.cloudinary.com') throw new Error('Unsupported media origin');
    if (req.headers.range && !/^bytes=\d*-\d*$/.test(req.headers.range)) return res.status(416).end();
    const upstream = await axios.get(url, { responseType: 'stream', timeout: 15000, maxRedirects: 0, headers: req.headers.range && !req.params.variant ? { Range: req.headers.range } : {} });
    res.status(upstream.status);
    for (const key of ['content-type','content-length','content-range','accept-ranges']) if (upstream.headers[key]) res.setHeader(key, upstream.headers[key]);
    upstream.data.on('error', () => res.destroy()); res.on('close', () => upstream.data.destroy()); upstream.data.pipe(res);
  } catch (e) {
    if (res.headersSent) return res.destroy();
    res.status(e.response?.status === 404 ? 404 : e.response?.status === 416 ? 416 : 503).json({ success: false, code: 'MEDIA_UNAVAILABLE' });
  }
}
router.get('/assets/:assetId', optionalAuth, deliver);
router.get('/assets/:assetId/:variant(thumbnail)', optionalAuth, deliver);
router.delete('/assets/:assetId', protect, async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.assetId).select('+publicId');
    if (!asset) return res.status(404).json({ success: false, code: 'MEDIA_NOT_FOUND' });
    if (String(asset.owner) !== String(req.user._id)) return res.status(403).json({ success: false, code: 'MEDIA_ACCESS_DENIED' });
    if (asset.status !== 'deleted') await managed.remove(asset);
    res.json({ success: true });
  } catch (e) { res.status(e.status || 503).json({ success: false, code: e.code || 'MEDIA_DELETE_FAILED' }); }
});
module.exports = router;
