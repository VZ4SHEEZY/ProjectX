'use strict';

/** Mongo filter for posts that may appear on public feeds, search, and discover surfaces. */
function publishedFeedMongoFilter(extra = {}) {
  return {
    status: 'published',
    isPublished: { $ne: false },
    scheduleStatus: { $nin: ['scheduled'] },
    ...extra,
  };
}

function isFutureScheduledPost(post) {
  if (!post || post.scheduleStatus !== 'scheduled') return false;
  if (!post.scheduledFor) return false;
  return new Date(post.scheduledFor).getTime() > Date.now();
}

module.exports = { publishedFeedMongoFilter, isFutureScheduledPost };