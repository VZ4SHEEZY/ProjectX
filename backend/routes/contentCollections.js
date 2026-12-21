const express = require('express');
const router = express.Router();
const { protect, optionalAuth } = require('../middleware/auth');
const ContentCollection = require('../models/ContentCollection');
const Post = require('../models/Post');
const User = require('../models/User');
const {
  canViewCollection,
  publicCollectionProjection,
  authorizedCollectionPosts,
  assertPostsBelongToAuthor,
} = require('../services/contentCollectionPolicy');
const { resolvePostDripStyleId, authorizeDripStyleId } = require('../services/dripCosmeticsValidation');
const { canViewProfile } = require('../services/accessPolicy');

function parseSchedule(body, currentStatus) {
  const scheduledFor = body.scheduledFor ? new Date(body.scheduledFor) : null;
  if (body.scheduleStatus === 'cancelled') {
    return { scheduledFor: null, scheduleStatus: 'cancelled' };
  }
  if (scheduledFor && !Number.isNaN(scheduledFor.getTime()) && scheduledFor.getTime() > Date.now()) {
    return { scheduledFor, scheduleStatus: 'scheduled', status: currentStatus === 'published' ? 'published' : 'draft' };
  }
  return { scheduledFor: null, scheduleStatus: 'none' };
}

router.get('/', protect, async (req, res) => {
  try {
    const rows = await ContentCollection.find({ author: req.user._id }).sort({ updatedAt: -1 }).limit(100).lean();
    res.json({ success: true, data: rows.map(publicCollectionProjection) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/', protect, async (req, res) => {
  try {
    if (!req.user.isCreator) return res.status(403).json({ success: false, message: 'Creator mode required' });
    const { title, description, coverUrl, coverThumbnailUrl, visibility, status, postIds, dripStyleId } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ success: false, message: 'Title required' });
    const orderedPostIds = await assertPostsBelongToAuthor(req.user._id, postIds || []);
    const authorizedDrip = await resolvePostDripStyleId(String(req.user._id), dripStyleId);
    const schedule = parseSchedule(req.body, status || 'draft');
    const doc = await ContentCollection.create({
      author: req.user._id,
      title: String(title).trim(),
      description: description || '',
      coverUrl: coverUrl || '',
      coverThumbnailUrl: coverThumbnailUrl || '',
      dripStyleId: authorizedDrip,
      visibility: visibility || 'public',
      status: schedule.status || status || 'draft',
      postIds: orderedPostIds,
      ...schedule,
    });
    res.status(201).json({ success: true, data: publicCollectionProjection(doc) });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
});

router.get('/by-creator/:userId', optionalAuth, async (req, res) => {
  try {
    const owner = await User.findById(req.params.userId).select('_id username profilePrivacy isPrivate isActive');
    if (!owner || owner.isActive === false) return res.json({ success: true, data: [] });
    if (!(await canViewProfile(req.user, owner)).allowed) {
      return res.json({ success: true, data: [] });
    }
    const rows = await ContentCollection.find({ author: owner._id, status: 'published', scheduleStatus: { $ne: 'scheduled' } })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();
    const visible = [];
    for (const row of rows) {
      if ((await canViewCollection(req.user, row, owner)).allowed) {
        visible.push(publicCollectionProjection(row));
      }
    }
    res.json({ success: true, data: visible });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const collection = await ContentCollection.findById(req.params.id);
    if (!collection) return res.status(404).json({ success: false, message: 'Collection not found' });
    const owner = await User.findById(collection.author).select('username displayName avatar faction profilePrivacy isPrivate isActive isCreator');
    const access = await canViewCollection(req.user, collection, owner);
    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this collection',
        code: access.reason,
      });
    }
    const posts = collection.postIds?.length
      ? await Post.find({ _id: { $in: collection.postIds } }).populate('author', 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction')
      : [];
    const order = new Map(collection.postIds.map((id, index) => [String(id), index]));
    posts.sort((a, b) => (order.get(String(a._id)) ?? 0) - (order.get(String(b._id)) ?? 0));
    const items = await authorizedCollectionPosts(req.user, owner, posts);
    res.json({
      success: true,
      data: {
        collection: publicCollectionProjection(collection),
        owner: owner ? { _id: owner._id, username: owner.username, displayName: owner.displayName } : null,
        posts: items,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const collection = await ContentCollection.findById(req.params.id);
    if (!collection) return res.status(404).json({ success: false, message: 'Collection not found' });
    if (String(collection.author) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    const update = {};
    ['title', 'description', 'coverUrl', 'coverThumbnailUrl', 'visibility', 'status'].forEach((field) => {
      if (req.body[field] !== undefined) update[field] = req.body[field];
    });
    if (req.body.postIds !== undefined) {
      update.postIds = await assertPostsBelongToAuthor(req.user._id, req.body.postIds || []);
    }
    if (req.body.dripStyleId !== undefined) {
      update.dripStyleId = await authorizeDripStyleId(String(req.user._id), req.body.dripStyleId);
    }
  if (req.body.scheduledFor !== undefined || req.body.scheduleStatus !== undefined) {
      Object.assign(update, parseSchedule(req.body, req.body.status || collection.status));
    }
    if (update.status === 'published' && collection.status !== 'published') {
      update.publishedAt = new Date();
      update.scheduleStatus = 'none';
      update.scheduledFor = undefined;
    }
    const updated = await ContentCollection.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (update.postIds) {
      await Post.updateMany(
        { author: req.user._id, collectionId: collection._id },
        { $set: { collectionId: null } },
      );
      if (update.postIds.length) {
        await Post.updateMany(
          { _id: { $in: update.postIds }, author: req.user._id },
          { $set: { collectionId: collection._id } },
        );
      }
    }
    res.json({ success: true, data: publicCollectionProjection(updated) });
  } catch (error) {
    res.status(error.status || 500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const collection = await ContentCollection.findById(req.params.id);
    if (!collection) return res.status(404).json({ success: false, message: 'Collection not found' });
    if (String(collection.author) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    await collection.deleteOne();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;