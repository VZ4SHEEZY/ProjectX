const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Post = require('../models/Post');
const { optionalAuth } = require('../middleware/auth');
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const { canViewPost, publicUserProjection, publicPostProjection, hasVerifiedAge } = require('../services/accessPolicy');

// @route   GET /api/search
// @desc    Search users and posts
// @access  Public/Private
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { 
      q, 
      type = 'all', // all, users, posts
      sort = 'relevance',
      page = 1,
      limit = 20
    } = req.query;

    if (typeof q !== 'string' || q.trim().length === 0 || q.trim().length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const searchQuery = q.trim();
    const safeSearch = escapeRegex(searchQuery);
    const results = {
      users: [],
      posts: []
    };

    // Search users
    if (type === 'all' || type === 'users') {
      const userQuery = {
        isActive: true,
        isQaAccount: { $ne: true },
        $or: [
          { username: { $regex: safeSearch, $options: 'i' } },
          { displayName: { $regex: safeSearch, $options: 'i' } },
          { bio: { $regex: safeSearch, $options: 'i' } }
        ]
      };

      const users = await User.find(userQuery)
        .select('username displayName avatar bio isVerified isCreator followersCount faction')
        .sort('-followersCount')
        .limit(type === 'all' ? 5 : limit * 1)
        .skip((page - 1) * limit);

      results.users = users.map(user => publicUserProjection(user));
    }

    // Search posts
    if (type === 'all' || type === 'posts') {
      const postQuery = {
        ...require('../services/postVisibilityQuery').publishedFeedMongoFilter(),
        $or: [
          { content: { $regex: safeSearch, $options: 'i' } },
          { tags: { $in: [new RegExp(safeSearch, 'i')] } }
        ]
      };

      // Only show public posts to non-logged in users
      if (!req.user) {
        postQuery.visibility = 'public';
      }

      // NSFW filtering
      if (!req.user || !hasVerifiedAge(req.user)) {
        postQuery.isNSFW = false;
      }

      const posts = await Post.find(postQuery)
        .populate('author', 'username displayName avatar isVerified isCreator profilePrivacy isPrivate faction showOnlineStatus')
        .sort(sort === 'relevance' ? '-stats.likes -stats.views' : '-createdAt')
        .limit(type === 'all' ? 10 : limit * 1)
        .skip((page - 1) * limit);

      for (const post of posts) if ((await canViewPost(req.user, post, post.author)).allowed) {
        results.posts.push(publicPostProjection(post));
      }
    }

    res.json({
      success: true,
      query: searchQuery,
      data: results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/search/trending
// @desc    Get trending searches
// @access  Public
router.get('/trending', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get trending hashtags from posts
    const trendingHashtags = await Post.aggregate([
      { $match: { status: 'published', visibility: 'public', isNSFW: false, createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: parseInt(limit) }
    ]);

    // Get trending creators
    const trendingCreators = await User.find({ isCreator: true, isActive: true, isQaAccount: { $ne: true } })
      .select('username displayName avatar followersCount')
      .sort('-followersCount')
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        hashtags: trendingHashtags.map(h => ({ tag: h._id, count: h.count })),
        creators: trendingCreators
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
});

// @route   GET /api/search/suggestions
// @desc    Get search suggestions (autocomplete)
// @access  Public
router.get('/suggestions', async (req, res) => {
  try {
    const { q, limit = 5 } = req.query;
    const resultLimit = Math.min(20, Math.max(1, parseInt(limit, 10) || 5));

    if (typeof q !== 'string' || q.trim().length === 0) {
      return res.json({
        success: true,
        data: []
      });
    }

    const searchQuery = q.trim().slice(0, 100);
    const safeSearch = escapeRegex(searchQuery);

    // Search users
    const users = await User.find({
      isActive: true,
      isQaAccount: { $ne: true },
      $or: [
      { username: { $regex: `^${safeSearch}`, $options: 'i' } },
      { displayName: { $regex: safeSearch, $options: 'i' } }
      ]
    })
    .select('username displayName avatar isVerified')
    .limit(resultLimit);

    // Search hashtags
    const hashtags = await Post.aggregate([
      { $match: { status: 'published', visibility: 'public', isNSFW: false, tags: { $regex: safeSearch, $options: 'i' } } },
      { $unwind: '$tags' },
      { $match: { tags: { $regex: safeSearch, $options: 'i' } } },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: resultLimit }
    ]);

    res.json({
      success: true,
      data: {
        users,
        hashtags: hashtags.map(({ _id: tag }) => ({ tag, type: 'hashtag' }))
      }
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
