'use strict';

const { id } = require('./relationshipPolicy');
const { buildContext, canViewProfile, canViewPost } = require('./accessPolicy');
const { isFutureScheduledPost } = require('./postVisibilityQuery');

async function canViewCollection(viewer, collection, owner) {
  if (!collection || !owner) return { allowed: false, reason: 'content_unavailable' };
  if (typeof owner === 'string' || owner?.constructor?.name === 'ObjectId') {
    owner = await require('../models/User').findById(owner).select('profilePrivacy isPrivate isActive faction');
  }
  if (!owner || owner.isActive === false) return { allowed: false, reason: 'content_unavailable' };
  const context = await buildContext(viewer, owner);
  if (context.blocked) return { allowed: false, reason: 'blocked', context };
  if (collection.status === 'draft' || collection.status === 'archived') {
    if (!context.isOwner) return { allowed: false, reason: 'content_unavailable', context };
  }
  if (collection.scheduleStatus === 'scheduled' && collection.scheduledFor) {
    if (new Date(collection.scheduledFor).getTime() > Date.now() && !context.isOwner) {
      return { allowed: false, reason: 'content_unavailable', context };
    }
  }
  if (context.isOwner) return { allowed: true, context };
  const profile = await canViewProfile(viewer, owner);
  if (!profile.allowed) return profile;
  const visibility = collection.visibility || 'public';
  if (!visibility || visibility === 'public') return { allowed: true, context };
  if (visibility === 'followers') {
    return context.follows
      ? { allowed: true, context }
      : { allowed: false, reason: 'followers_required', context };
  }
  if (visibility === 'faction') {
    const matchesFaction = Boolean(viewer?.faction && owner.faction && viewer.faction === owner.faction);
    return { allowed: matchesFaction, reason: matchesFaction ? undefined : 'faction_required', context };
  }
  if (visibility === 'subscribers') {
    return context.subscribed
      ? { allowed: true, context }
      : { allowed: false, reason: 'subscription_required', context };
  }
  if (visibility === 'ppv') {
    return { allowed: false, reason: 'purchase_required', context };
  }
  return { allowed: false, reason: 'subscription_required', context };
}

function publicCollectionProjection(collection) {
  const source = collection?.toObject ? collection.toObject() : { ...collection };
  const fields = [
    '_id',
    'title',
    'description',
    'coverUrl',
    'coverThumbnailUrl',
    'dripStyleId',
    'visibility',
    'status',
    'postIds',
    'createdAt',
    'updatedAt',
  ];
  const result = Object.fromEntries(fields.filter((key) => source[key] !== undefined).map((key) => [key, source[key]]));
  if (Array.isArray(result.postIds)) {
    result.postIds = result.postIds.map((entry) => String(entry?._id || entry));
  }
  result.postCount = Array.isArray(source.postIds) ? source.postIds.length : 0;
  return result;
}

async function authorizedCollectionPosts(viewer, owner, posts) {
  const allowed = [];
  for (const post of posts) {
    if (isFutureScheduledPost(post)) continue;
    if (post.status !== 'published' && id(viewer) !== id(owner)) continue;
    const check = await canViewPost(viewer, post, owner);
    if (check.allowed) {
      const { publicPostProjection } = require('./accessPolicy');
      allowed.push(publicPostProjection(post));
    }
  }
  return allowed;
}

async function viewerOwnsCollection(viewerId, collection) {
  return Boolean(viewerId && collection?.author && String(collection.author) === String(viewerId));
}

async function assertPostsBelongToAuthor(authorId, postIds) {
  if (!postIds?.length) return [];
  const Post = require('../models/Post');
  const unique = [...new Set(postIds.map((p) => String(p)))];
  const posts = await Post.find({ _id: { $in: unique }, author: authorId }).select('_id');
  if (posts.length !== unique.length) {
    const err = new Error('One or more posts do not belong to this creator');
    err.status = 400;
    throw err;
  }
  return unique;
}

module.exports = {
  canViewCollection,
  publicCollectionProjection,
  authorizedCollectionPosts,
  viewerOwnsCollection,
  assertPostsBelongToAuthor,
};