'use strict';

const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Follow = require('../models/Follow');
const FactionMembership = require('../models/FactionMembership');
const { DATASET_ID } = require('./stagingDemoSeed');

const PERMANENT_REVIEW_PREFIX = 'qa_review52_';
const PERMANENT_REVIEW_USERNAMES = new Set(['qa_review52_primary', 'qa_review52_peer']);

async function countDemoEngagement(authorIds) {
  if (!authorIds.length) {
    return { posts: 0, videos: 0, images: 0, text: 0, comments: 0, likesOnDemoPosts: 0 };
  }
  const posts = await Post.find({ author: { $in: authorIds }, status: 'published' }).select('type stats likedBy mediaUrl').lean();
  let likesOnDemoPosts = 0;
  let comments = 0;
  const byType = { video: 0, image: 0, text: 0, other: 0 };
  for (const post of posts) {
    if (post.type === 'video' || post.type === 'image' || post.type === 'text') byType[post.type] += 1;
    else byType.other += 1;
    likesOnDemoPosts += post.stats?.likes || (post.likedBy?.length || 0);
  }
  comments = await Comment.countDocuments({ post: { $in: posts.map(p => p._id) } });
  return {
    posts: posts.length,
    videos: byType.video || 0,
    images: byType.image || 0,
    text: byType.text || 0,
    comments,
    likesOnDemoPosts,
    playableVideoUrls: posts.filter(p => p.type === 'video' && isPlayableVideoUrl(p.mediaUrl)).length,
  };
}

function isPlayableVideoUrl(url) {
  if (!url) return false;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return true;
  return String(url).includes('gtv-videos-bucket/sample/');
}

async function analyzeDemoPostDuplicates(datasetId) {
  const users = await User.find({ isStagingDemo: true, stagingDemoDataset: datasetId }).select('_id').lean();
  const ids = users.map(u => u._id);
  if (!ids.length) return { duplicateGroups: 0, extraDuplicatePosts: 0, note: 'no_demo_users' };
  const posts = await Post.find({ author: { $in: ids } }).select('author type mediaUrl tags').lean();
  const groups = new Map();
  for (const post of posts) {
    const key = `${post.author}:${post.type}:${post.mediaUrl || ''}`;
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  let duplicateGroups = 0;
  let extraDuplicatePosts = 0;
  for (const count of groups.values()) {
    if (count > 1) {
      duplicateGroups += 1;
      extraDuplicatePosts += count - 1;
    }
  }
  const untaggedDataset = posts.filter(p => !(p.tags || []).some(t => String(t).startsWith('demo_dataset_'))).length;
  return {
    duplicateGroups,
    extraDuplicatePosts,
    untaggedDatasetPosts: untaggedDataset,
    note: 'Investigation only — additive seed reconciles tags; no destructive delete.',
  };
}

async function collectStagingDataInventory(options = {}) {
  const datasetId = options.datasetId || DATASET_ID;
  const demoUsers = await User.find({ isStagingDemo: true, stagingDemoDataset: datasetId })
    .select('_id username isCreator faction')
    .lean();
  const demoIds = demoUsers.map(u => u._id);
  const engagement = await countDemoEngagement(demoIds);

  const permanentReview = await User.find({ username: { $in: [...PERMANENT_REVIEW_USERNAMES] } })
    .select('username isQaAccount isActive')
    .lean();
  const review52QaTotal = await User.countDocuments({ username: { $regex: `^${PERMANENT_REVIEW_PREFIX}` } });
  const qaEphemeral = await User.countDocuments({ isQaAccount: true, username: { $not: { $regex: `^${PERMANENT_REVIEW_PREFIX}` } } });
  const aiActors = await User.countDocuments({ isAiActor: true, isActive: { $ne: false } });

  const feedEligibleQuery = {
    status: 'published',
    visibility: 'public',
    isNSFW: false,
    $or: [
      { mediaUrl: { $regex: /\.(mp4|webm|mov)(\?|$)/i } },
      { mediaUrl: { $regex: /gtv-videos-bucket\/sample\// } },
    ],
  };
  const feedEligibleVideos = await Post.countDocuments(feedEligibleQuery);

  const followsInvolvingDemo = demoIds.length
    ? await Follow.countDocuments({ $or: [{ follower: { $in: demoIds } }, { followed: { $in: demoIds } }] })
  : 0;
  const reviewerPrimary = await User.findOne({ username: 'qa_review52_primary' }).select('_id').lean();
  const reviewerFollowsDemo = reviewerPrimary
    ? await Follow.countDocuments({ follower: reviewerPrimary._id, followed: { $in: demoIds } })
    : 0;

  return {
    collectedAt: new Date().toISOString(),
    datasetId,
    demonstration: {
      creators: demoUsers.length,
      creatorUsernames: demoUsers.map(u => u.username).sort(),
      ...engagement,
    },
    permanentAccounts: {
      review52Users: permanentReview.length,
      review52: permanentReview.map(u => ({ username: u.username, isQaAccount: u.isQaAccount, isActive: u.isActive })),
      review52QaAccountsTotal: review52QaTotal,
      qaEphemeralAccounts: qaEphemeral,
    },
    platform: {
      aiInhabitants: aiActors,
      publishedPostsTotal: await Post.countDocuments({ status: 'published', visibility: 'public' }),
      feedEligiblePublicVideos: feedEligibleVideos,
      factionMembershipsDemo: demoIds.length
        ? await FactionMembership.countDocuments({ user: { $in: demoIds }, status: 'active' })
        : 0,
    },
    socialGraph: {
      demoFollowEdges: followsInvolvingDemo,
      review52FollowsDemoCreators: reviewerFollowsDemo,
    },
    duplicateInvestigation: await analyzeDemoPostDuplicates(datasetId),
  };
}

module.exports = {
  collectStagingDataInventory,
  isPlayableVideoUrl,
  PERMANENT_REVIEW_PREFIX,
};