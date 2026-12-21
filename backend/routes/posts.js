const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const User = require('../models/User');
const { protect, optionalAuth, requireAgeVerified } = require('../middleware/auth');
const { createNotification } = require('./notifications');
const Notification = require('../models/Notification');
const ContentView = require('../models/ContentView');
const { hasVerifiedAge, canViewPost, canViewProfile, publicUserProjection, publicPostProjection } = require('../services/accessPolicy');
const { id, isBlockedEitherWay } = require('../services/relationshipPolicy');
const { hasPlatformRole, auditPlatformAction } = require('../services/platformAuthorization');
const { withProgressionOutbox } = require('../progression/runtime/outbox');
const { publishedFeedMongoFilter } = require('../services/postVisibilityQuery');
const { notifyFollowersNewPost, enqueueCreationPublished } = require('../services/postPublishSideEffects');
const { resolvePublishState } = require('../services/postPublishState');

function setPrivateFeedCache(res) {
  res.set('Cache-Control', 'private, max-age=15, stale-while-revalidate=30');
}

async function filterAuthorizedPosts(viewer, posts) {
  const allowed = [];
  for (const post of posts) if ((await canViewPost(viewer, post, post.author)).allowed) {
    const value = publicPostProjection(post);
    allowed.push(value);
  }
  return allowed;
}

function isObviouslyViewableProfile(viewer, owner) {
  const viewerId = id(viewer);
  const ownerId = id(owner);
  if (viewerId && ownerId && viewerId === ownerId) return true;
  const privacy = owner?.profilePrivacy || (owner?.isPrivate ? 'private' : 'public');
  if (privacy === 'public') return true;
  if (privacy === 'users' && viewerId) return true;
  return false;
}

/** Batched block checks per author — avoids N×canViewPost DB fan-out on public feeds. */
async function filterPublicVisibilityFeedPosts(viewer, posts) {
  if (!posts.length) return [];
  const viewerId = id(viewer);
  const uniqueAuthors = new Map();
  for (const post of posts) {
    const owner = post.author;
    const ownerId = id(owner);
    if (ownerId && !uniqueAuthors.has(ownerId)) uniqueAuthors.set(ownerId, owner);
  }
  const blockedAuthors = new Set();
  await Promise.all(
    [...uniqueAuthors.keys()].map(async (ownerId) => {
      if (!viewerId || ownerId === viewerId) return;
      if (await isBlockedEitherWay(viewerId, ownerId)) blockedAuthors.add(ownerId);
    }),
  );
  const profileCache = new Map();
  const allowed = [];
  for (const post of posts) {
    const owner = post.author;
    const ownerId = id(owner);
    if (!ownerId || owner?.isActive === false) continue;
    if (blockedAuthors.has(ownerId)) continue;
    if (post.isNSFW && !hasVerifiedAge(viewer)) continue;
    let profileOk = profileCache.get(ownerId);
    if (profileOk === undefined) {
      if (isObviouslyViewableProfile(viewer, owner)) {
        profileOk = true;
      } else {
        const profile = await canViewProfile(viewer, owner);
        profileOk = profile.allowed;
      }
      profileCache.set(ownerId, profileOk);
    }
    if (!profileOk) continue;
    const visibility = post.visibility || 'public';
    if (visibility === 'public' || visibility === 'free') {
      allowed.push(publicPostProjection(post));
      continue;
    }
    const check = await canViewPost(viewer, post, owner);
    if (check.allowed) allowed.push(publicPostProjection(post));
  }
  return allowed;
}

function pagination(query, defaultLimit = 20) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

// @route   GET /api/posts
// @desc    Get all posts (feed)
// @access  Public/Private
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      type,
      visibility,
      sort = '-createdAt',
      page = 1,
      limit = 50,
      following = false,
      author
    } = req.query;

    const query = publishedFeedMongoFilter();

    // Filter by author (for user profile posts)
    if (author) {
      query.author = author;
    }

    // Filter by post type
    if (type) query.type = type;

    // Filter by visibility
    if (visibility) {
      query.visibility = visibility;
    } else {
      // Default: only show public posts to non-logged in users
      // Logged-in users can see public, subscribers, ppv, and faction (if in faction)
      if (!req.user) query.visibility = 'public';
    }

    // Filter by following (for personalized feed)
    if (following === 'true' && req.user) {
      query.author = { $in: req.user.following };
    }

    // NSFW content filtering
    if (!req.user || !hasVerifiedAge(req.user)) {
      query.isNSFW = false;
    }

    const posts = await Post.find(query)
      .populate('author', 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Check access for each post - skip if canAccess fails
    let postsWithAccess = await filterAuthorizedPosts(req.user, posts);
    const { prioritizeDiscoverFeedPosts } = require('../services/discoverFeedCuration');
    if (!author && String(sort).includes('createdAt') && !type) {
      postsWithAccess = prioritizeDiscoverFeedPosts(postsWithAccess);
    }

    const count = await Post.countDocuments(query);

    res.json({
      success: true,
      count: postsWithAccess.length,
      total: postsWithAccess.length,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
      data: postsWithAccess
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/posts/foryou
// @desc    Get personalized "For You" feed (discovers public content or faction posts)
// @access  Private
router.get('/feed/foryou', protect, async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);

    // Simple feed: show all published public posts
    const { discoverSurfaceMongoExclusions, prioritizeDiscoverFeedPosts } = require('../services/discoverFeedCuration');
    let query = publishedFeedMongoFilter({
      visibility: 'public',
      ...discoverSurfaceMongoExclusions(),
    });

    // Exclude NSFW for non-verified users
    if (!hasVerifiedAge(req.user)) {
      query.isNSFW = false;
    }

    const authorFields = 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive';
    const fetchLimit = Math.min(150, Math.max(limit * 4, limit));
    let posts = await Post.find({ ...query, mediaUrl: { $nin: [null, ''] } })
      .select('type title content description mediaUrl thumbnailUrl createdAt visibility isNSFW monetizationType price tags stats author faction')
      .populate('author', authorFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(fetchLimit)
      .lean();
    if (posts.length < limit) {
      const filler = await Post.find(query)
        .select('type title content description mediaUrl thumbnailUrl createdAt visibility isNSFW monetizationType price tags stats author faction')
        .populate('author', authorFields)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(fetchLimit)
        .lean();
      const seen = new Set(posts.map(p => String(p._id)));
      for (const row of filler) {
        if (posts.length >= fetchLimit) break;
        const id = String(row._id);
        if (seen.has(id)) continue;
        seen.add(id);
        posts.push(row);
      }
    }

    const postsWithAccess = await filterPublicVisibilityFeedPosts(req.user, posts);
    const curated = prioritizeDiscoverFeedPosts(postsWithAccess).slice(0, limit);
    const hasMore = postsWithAccess.length > limit || posts.length >= fetchLimit;

    setPrivateFeedCache(res);
    res.json({
      success: true,
      count: curated.length,
      total: hasMore ? skip + curated.length + 1 : skip + curated.length,
      totalPages: hasMore ? page + 1 : page,
      currentPage: page,
      hasMore,
      data: curated
    });
  } catch (error) {
    console.error('Feed error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/posts/following
// @desc    Get feed from followed users only
// @access  Private
router.get('/feed/following', protect, async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);

    if (req.user.following.length === 0) {
      setPrivateFeedCache(res);
      return res.json({
        success: true,
        count: 0,
        total: 0,
        data: [],
        message: 'Follow some creators to see their posts here'
      });
    }

    const userFaction = req.user.faction;

    const query = publishedFeedMongoFilter({
      author: { $in: req.user.following },
      $or: [
        { visibility: { $ne: 'faction' } },
        { visibility: 'faction', faction: userFaction }
      ]
    });

    if (!hasVerifiedAge(req.user)) {
      query.isNSFW = false;
    }

    const authorFields = 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive';
    const posts = await Post.find(query)
      .select('type title content description mediaUrl thumbnailUrl createdAt visibility isNSFW monetizationType price tags stats author faction')
      .populate('author', authorFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const postsWithAccess = await filterAuthorizedPosts(req.user, posts);
    const total = await Post.countDocuments(query);

    setPrivateFeedCache(res);
    res.json({
      success: true,
      count: postsWithAccess.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      hasMore: skip + posts.length < total,
      data: postsWithAccess
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/posts/feed/faction
// @desc    Get faction-only feed (private to faction members)
// @access  Private
router.get('/feed/faction', protect, async (req, res) => {
  try {
    const { page, limit, skip } = pagination(req.query);

    // Check if user is in a faction
    if (!req.user.faction || req.user.faction === 'Unaffiliated') {
      setPrivateFeedCache(res);
      return res.json({
        success: true,
        count: 0,
        data: [],
        message: 'Join a faction to see faction-exclusive content'
      });
    }

    const userFaction = req.user.faction;

    const query = publishedFeedMongoFilter({
      faction: userFaction,
      visibility: 'faction',
    });

    // Exclude NSFW for non-verified users
    if (!hasVerifiedAge(req.user)) {
      query.isNSFW = false;
    }

    const authorFields = 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive';
    const posts = await Post.find(query)
      .select('type title content description mediaUrl thumbnailUrl createdAt visibility isNSFW monetizationType price tags stats author faction')
      .populate('author', authorFields)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const postsWithAccess = await filterAuthorizedPosts(req.user, posts);

    const count = await Post.countDocuments(query);

    setPrivateFeedCache(res);
    res.json({
      success: true,
      count: postsWithAccess.length,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      hasMore: skip + posts.length < count,
      data: postsWithAccess
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/posts/trending
// @desc    Get trending posts
// @access  Public
router.get('/feed/trending', async (req, res) => {
  try {
    const { timeframe = '7d' } = req.query;
    const { page, limit, skip } = pagination(req.query, 10);

    // Calculate time range
    const timeRanges = {
      '24h': 24 * 60 * 60 * 1000,
      '7d': 7 * 24 * 60 * 60 * 1000,
      '30d': 30 * 24 * 60 * 60 * 1000
    };

    const since = new Date(Date.now() - (timeRanges[timeframe] || timeRanges['24h']));

    const query = publishedFeedMongoFilter({
      visibility: 'public',
      isNSFW: false,
    });
    // Rank real public content. A timeframe is a preference, not an empty-feed
    // trap: if it contains no posts, fall back to the full public catalog.
    let effectiveQuery = { ...query, createdAt: { $gte: since } };
    if (!await Post.exists(effectiveQuery)) effectiveQuery = query;
    const posts = await Post.find(effectiveQuery)
    .populate('author', 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive')
    .sort({ 'stats.likes': -1, 'stats.views': -1, createdAt: -1 })
    .limit(limit)
    .skip(skip);
    const total = await Post.countDocuments(effectiveQuery);

    res.json({
      success: true,
      count: posts.length,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      hasMore: skip + posts.length < total,
      data: posts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/posts/:id
// @desc    Get single post
// @access  Public/Private
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus isActive')
      ;

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const access = await canViewPost(req.user, post, post.author);
    if (!access.allowed) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this content',
        code: access.reason,
        requiresAgeVerification: access.reason === 'age_verification_required',
        requiresSubscription: access.reason === 'subscription_required',
        requiresPurchase: access.reason === 'purchase_required'
      });
    }

    const postObj = publicPostProjection(post);

    res.json({
      success: true,
      data: postObj
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/posts
// @desc    Create a new post with auto-faction assignment
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const {
      content,
      type,
      mediaUrl,
      thumbnail,
      thumbnailUrl,
      visibility,
      price,
      isNSFW,
      isSensitive,
      tags,
      location,
      duration,
      dripStyleId,
      monetizationType,
      status: bodyStatus,
      scheduledFor: bodyScheduledFor,
      scheduleStatus: bodyScheduleStatus,
      collectionId,
    } = req.body;

    // Validate required fields
    if (!content && !mediaUrl) {
      return res.status(400).json({
        success: false,
        message: 'Content or media is required'
      });
    }

    // Check age verification for NSFW
    if (isNSFW && !hasVerifiedAge(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Age verification required for NSFW content'
      });
    }

    const storedMediaUrl = require('../services/managedMedia').canonicalPath(mediaUrl);
    const { resolvePostDripStyleId } = require('../services/dripCosmeticsValidation');
    const { maybeTagQaAutomation } = require('../services/discoverFeedCuration');
    const authorizedDripStyleId = await resolvePostDripStyleId(String(req.user._id), dripStyleId);
    const publishTags = maybeTagQaAutomation(content, tags || []);
    const publishState = resolvePublishState({
      status: bodyStatus,
      scheduledFor: bodyScheduledFor,
      scheduleStatus: bodyScheduleStatus,
    });
    const post = await withProgressionOutbox(async ({ session, enqueue }) => {
      const [created] = await Post.create([{
        author: req.user._id, content, type: type || 'text', mediaUrl: storedMediaUrl,
        thumbnail: thumbnail || thumbnailUrl || '',
        thumbnailUrl: thumbnailUrl || thumbnail || '',
        dripStyleId: authorizedDripStyleId,
        visibility: visibility || 'public',
        monetizationType: monetizationType || 'free',
        price, isNSFW: isNSFW || false,
        isSensitive: isSensitive || false, tags: publishTags, location, duration,
        status: publishState.status,
        scheduleStatus: publishState.scheduleStatus,
        scheduledFor: publishState.scheduledFor || undefined,
        isPublished: publishState.isPublished,
        publishedAt: publishState.publishNow ? new Date() : undefined,
        collectionId: collectionId || null,
        faction: req.user.faction
      }], { session });
      await require('../services/managedMedia').bind(storedMediaUrl, req.user._id, created._id, session);
      if (publishState.publishNow) {
        await enqueueCreationPublished(enqueue, req.user._id, created, session);
      }
      return created;
    });

    await post.populate('author', 'username displayName avatar isVerified');

    if (publishState.publishNow) {
      await notifyFollowersNewPost(req.user, post._id);
    }

    if (collectionId) {
      const ContentCollection = require('../models/ContentCollection');
      await ContentCollection.findOneAndUpdate(
        { _id: collectionId, author: req.user._id },
        { $addToSet: { postIds: post._id } },
      );
    }

    res.status(201).json({
      success: true,
      data: publicPostProjection(post)
    });
  } catch (error) {
    res.status(error.status || 500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   PUT /api/posts/:id
// @desc    Update a post
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check ownership
    const administrativeOverride = post.author.toString() !== req.user._id.toString();
    if (administrativeOverride && !await hasPlatformRole(req.user, 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this post'
      });
    }

    if (post.moderationState === 'removed') return res.status(403).json({ success: false, message: 'Moderated content cannot be edited or republished' });
    if ((post.isNSFW || req.body.isNSFW) && !hasVerifiedAge(req.user)) return res.status(403).json({ success: false, message: 'Age verification provider unavailable' });
    const updateFields = {};
    const allowedFields = ['title', 'description', 'content', 'thumbnail', 'thumbnailUrl', 'visibility', 'price', 'isNSFW', 'isSensitive', 'tags', 'status', 'dripStyleId', 'mediaUrl', 'collectionId'];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updateFields[field] = req.body[field];
      }
    });
    if (req.body.scheduledFor !== undefined || req.body.scheduleStatus !== undefined || req.body.status !== undefined) {
      const next = resolvePublishState({
        status: req.body.status !== undefined ? req.body.status : post.status,
        scheduledFor: req.body.scheduledFor !== undefined ? req.body.scheduledFor : post.scheduledFor,
        scheduleStatus: req.body.scheduleStatus,
      });
      updateFields.status = next.status;
      updateFields.scheduleStatus = next.scheduleStatus;
      updateFields.scheduledFor = next.scheduledFor;
      updateFields.isPublished = next.isPublished;
      if (next.publishNow && post.status !== 'published' && !post.publishedAt) {
        updateFields.publishedAt = new Date();
      }
    }
    if (req.body.dripStyleId !== undefined) {
      const { authorizeDripStyleId } = require('../services/dripCosmeticsValidation');
      const ownerId = String(post.author);
      updateFields.dripStyleId = await authorizeDripStyleId(ownerId, req.body.dripStyleId);
    }

    const shouldFinalizePublish = Boolean(
      updateFields.publishedAt && post.status !== 'published' && !post.publishedAt,
    );
    const update = async ({ session, enqueue } = {}) => {
      const updated = await Post.findOneAndUpdate({ _id: req.params.id, moderationState: { $ne: 'removed' } }, updateFields, { new: true, runValidators: true, ...(session ? { session } : {}) }).populate('author', 'username displayName avatar isVerified');
      if (!updated) throw new Error('Content was removed by moderation');
      if (shouldFinalizePublish && enqueue) {
        await enqueueCreationPublished(enqueue, updated.author, updated, session);
      }
      if (administrativeOverride) await auditPlatformAction(req.user, 'modify_post', { targetType: 'post', targetId: updated._id, fields: Object.keys(updateFields) }, { session });
      return updated;
    };
    post = (administrativeOverride || shouldFinalizePublish)
      ? await withProgressionOutbox(({ session, enqueue }) => update({ session, enqueue }))
      : await update();
    if (shouldFinalizePublish) {
      const author = await User.findById(post.author);
      if (author) await notifyFollowersNewPost(author, post._id);
    }

    res.json({
      success: true,
      data: publicPostProjection(post)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   DELETE /api/posts/:id
// @desc    Delete a post
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check ownership
    const administrativeOverride = post.author.toString() !== req.user._id.toString();
    if (administrativeOverride && !await hasPlatformRole(req.user, 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this post'
      });
    }

    if (administrativeOverride) await withProgressionOutbox(async ({ session }) => {
      await post.deleteOne({ session });
      await auditPlatformAction(req.user, 'delete_post', { targetType: 'post', targetId: post._id }, { session });
    });
    else await post.deleteOne();
    await require('../services/managedMedia').removeForPost(post);

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/posts/:id/like
// @desc    Like/unlike a post
// @access  Private
router.post('/:id/like', protect, async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    if (!(await canViewPost(req.user, post)).allowed) return res.status(403).json({ success: false, message: 'Post access denied' });

    const isLiked = post.likedBy.some(id => id.toString() === req.user._id.toString());
    post = await withProgressionOutbox(async ({ session, enqueue }) => {
      const current = await Post.findById(req.params.id).session(session);
      const currentlyLiked = current.likedBy.some(id => id.toString() === req.user._id.toString());
      if (currentlyLiked) { current.likedBy = current.likedBy.filter(id => id.toString() !== req.user._id.toString()); current.stats.likes = Math.max(0, current.stats.likes - 1); }
      else { current.likedBy.push(req.user._id); current.stats.likes += 1; }
      await current.save({ session });
      const transition = currentlyLiked ? 'unliked' : 'liked';
      if (!currentlyLiked) await enqueue({ principal: 'social', eventType: 'engagement.received', activityClass: 'ENGAGE', actorId: req.user._id, beneficiaryId: current.author,
        occurredAt: current.updatedAt, subject: { type: 'user', id: String(current.author) }, object: { type: 'post', id: String(current._id) },
        source: { objectType: 'post_reaction', objectId: `${current._id}:${req.user._id}`, transition, version: String(current.__v) } });
      return current;
    });
    if (!isLiked && post.author.toString() !== req.user._id.toString()) {
      await createNotification(post.author, req.user._id, 'like', {
        post: post._id,
        message: `${req.user.displayName || req.user.username} liked your post`,
      }, req.app.get('io'));
    }

    res.json({
      success: true,
      isLiked: !isLiked,
      likes: post.stats.likes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   POST /api/posts/:id/view
// @desc    Record a view (for videos)
// @access  Public
router.post('/:id/view', optionalAuth, async (req, res) => {
  try {
    let post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }
    if (!(await canViewPost(req.user, post)).allowed) return res.status(403).json({ success: false, message: 'Post access denied' });
    await ContentView.create({ post: post._id, viewer: req.user?._id });
    // This legacy counter is display-only engagement. ContentView records are permanently
    // progression-ineligible and must never feed faction/allegiance/war calculations.
    await Post.updateOne({ _id: post._id }, { $inc: { 'stats.views': 1 } });

    res.json({
      success: true,
      views: (post.stats?.views || 0) + 1,
      trustClass: 'untrusted_engagement',
      progressionEligible: false
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

module.exports = router;
