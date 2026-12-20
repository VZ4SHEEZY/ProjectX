'use strict';

const express = require('express');
const User = require('../models/User');
const { optionalAuth, protect } = require('../middleware/auth');
const { findAnchorPost, anchorPublicPayload } = require('../services/stagingAiSocialAnchor');
const { listBondsForHuman, publicBondView } = require('../services/aiInhabitantBond');
const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const OutriderAgentRelationship = require('../models/OutriderAgentRelationship');

const router = express.Router();

router.get('/bridge/:agentId', optionalAuth, async (req, res, next) => {
  try {
    const agentId = String(req.params.agentId || '').trim();
    if (!agentId) return res.status(400).json({ success: false, message: 'agentId required' });
    const aiUser = await User.findOne({ outriderAgentId: agentId, isAiActor: true, isActive: { $ne: false } })
      .select('username displayName avatar faction bio aiEntityRole outriderAgentId')
      .lean();
    if (!aiUser) {
      return res.json({
        success: true,
        data: null,
        disclaimer: 'No CyberDope profile linked for this Outrider agent on this environment.',
      });
    }
    const bondCount = await require('../models/AiInhabitantBond').countDocuments({ aiUser: aiUser._id });
    res.json({
      success: true,
      data: {
        outriderAgentId: agentId,
        cyberdopeUserId: String(aiUser._id),
        username: aiUser.username,
        displayName: aiUser.displayName,
        avatar: aiUser.avatar,
        faction: aiUser.faction,
        bio: aiUser.bio,
        role: aiUser.aiEntityRole || 'inhabitant',
        relationshipBonds: bondCount,
        observeInOutrider: true,
      },
      architecture: 'Outrider is the home world; CyberDope is the social layer for inhabitants.',
      simulationDisclosure: 'Staging may use deterministic simulation for autonomous posts and replies.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/social-anchor', optionalAuth, async (_req, res, next) => {
  try {
    const post = await findAnchorPost();
    if (!post || !post.author || post.author.isActive === false) {
      return res.json({ success: true, data: null, disclaimer: 'Anchor not seeded on this environment.' });
    }
    res.json({ success: true, data: anchorPublicPayload(post, post.author) });
  } catch (error) {
    next(error);
  }
});

router.get('/relationships/me', protect, async (req, res, next) => {
  try {
    const bonds = await listBondsForHuman(req.user._id);
    const aiIds = bonds.map(b => b.aiUser);
    const users = await User.find({ _id: { $in: aiIds } }).select('username displayName avatar isAiActor outriderAgentId').lean();
    const byId = Object.fromEntries(users.map(u => [String(u._id), u]));
    res.json({
      success: true,
      data: bonds.map(b => publicBondView(b, byId[String(b.aiUser)])),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/agent-relationships/:agentId', optionalAuth, async (req, res, next) => {
  try {
    const agentId = String(req.params.agentId || '').trim();
    if (!agentId) return res.status(400).json({ success: false, message: 'agentId required' });
    const { canonicalRelationshipKind } = require('../services/outriderRelationshipKind');
    const rows = await OutriderAgentRelationship.find({
      $or: [{ sourceAgentId: agentId }, { targetAgentId: agentId }],
    }).sort({ updatedAt: -1 }).limit(24).lean();
    res.json({
      success: true,
      data: rows.map(r => ({
        sourceAgentId: r.sourceAgentId,
        targetAgentId: r.targetAgentId,
        kind: r.kind,
        kindCanonical: canonicalRelationshipKind(r.kind),
        strength: r.strength,
        publicState: r.publicState || {},
        updatedAt: r.updatedAt,
      })),
      simulationDisclosure: 'Agent–agent bonds are persisted in Outrider; private memory refs are not exposed.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/relationships/:aiUserId/timeline', optionalAuth, async (req, res, next) => {
  try {
    const aiUser = await User.findById(req.params.aiUserId).select('username outriderAgentId isAiActor');
    if (!aiUser?.isAiActor) return res.status(404).json({ success: false, message: 'AI inhabitant not found' });
    const viewerId = req.user?._id;
    const isSelf = viewerId && await require('../models/AiInhabitantBond').findOne({ humanUser: viewerId, aiUser: aiUser._id }).lean();
    const events = await OutriderWorldEvent.find({
      actorAgentIds: aiUser.outriderAgentId,
      eventType: 'cyberdope.activity.mirrored',
      'payload.activityKind': { $regex: /^relationship\./ },
    }).sort({ occurredAt: -1 }).limit(12).lean();
    res.json({
      success: true,
      data: events.map(e => ({
        eventId: e.eventId,
        occurredAt: e.occurredAt,
        label: e.payload?.activityKind?.replace('relationship.', '') || 'interaction',
        narrative: e.payload?.narrative,
        familiarity: e.payload?.familiarity,
        simulated: e.payload?.simulated !== false,
      })),
      bondVisible: Boolean(isSelf),
      simulationDisclosure: 'Public timeline excludes private DM content.',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;