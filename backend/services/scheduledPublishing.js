'use strict';

const Post = require('../models/Post');
const ContentCollection = require('../models/ContentCollection');
const User = require('../models/User');
const { withProgressionOutbox } = require('../progression/runtime/outbox');
const { notifyFollowersNewPost, enqueueCreationPublished } = require('./postPublishSideEffects');
const observability = require('./observability');

const DEFAULT_INTERVAL_MS = Number.parseInt(process.env.SCHEDULED_PUBLISH_INTERVAL_MS || '60000', 10);

async function publishDueScheduledPost(postId) {
  return withProgressionOutbox(async ({ session, enqueue }) => {
    const now = new Date();
    const updated = await Post.findOneAndUpdate(
      {
        _id: postId,
        scheduleStatus: 'scheduled',
        scheduledFor: { $lte: now },
        status: { $ne: 'published' },
      },
      {
        $set: {
          status: 'published',
          scheduleStatus: 'none',
          isPublished: true,
          publishedAt: now,
        },
        $unset: { scheduledFor: '' },
      },
      { new: true, session },
    );
    if (!updated) return null;
    const author = await User.findById(updated.author).session(session);
    if (author) {
      await enqueueCreationPublished(enqueue, author._id, updated, session);
    }
    return { post: updated, author };
  });
}

async function publishDueScheduledCollection(collectionId) {
  const now = new Date();
  return ContentCollection.findOneAndUpdate(
    {
      _id: collectionId,
      scheduleStatus: 'scheduled',
      scheduledFor: { $lte: now },
      status: { $ne: 'published' },
    },
    {
      $set: { status: 'published', scheduleStatus: 'none', publishedAt: now },
      $unset: { scheduledFor: '' },
    },
    { new: true },
  );
}

async function processDueScheduledCollections({ limit = 25 } = {}) {
  const now = new Date();
  const due = await ContentCollection.find({
    scheduleStatus: 'scheduled',
    scheduledFor: { $lte: now },
    status: { $ne: 'published' },
  })
    .sort({ scheduledFor: 1 })
    .limit(limit)
    .select('_id');
  let published = 0;
  for (const row of due) {
    try {
      const updated = await publishDueScheduledCollection(row._id);
      if (updated) published += 1;
    } catch (error) {
      observability.recordError('scheduled_collection_publish_failed', error, {
        collectionId: String(row._id),
      });
    }
  }
  return { scanned: due.length, published };
}

async function processDueScheduledPosts({ limit = 25 } = {}) {
  const now = new Date();
  const due = await Post.find({
    scheduleStatus: 'scheduled',
    scheduledFor: { $lte: now },
    status: { $ne: 'published' },
  })
    .sort({ scheduledFor: 1 })
    .limit(limit)
    .select('_id');

  let published = 0;
  for (const row of due) {
    try {
      const result = await publishDueScheduledPost(row._id);
      if (!result?.post) continue;
      published += 1;
      if (result.author) {
        await notifyFollowersNewPost(result.author, result.post._id);
      }
    } catch (error) {
      observability.recordError('scheduled_publish_failed', error, { postId: String(row._id) });
    }
  }
  return { scanned: due.length, published };
}

function startScheduledPublishingLoop(options = {}) {
  if (process.env.SCHEDULED_PUBLISH_ENABLED === 'false') {
    return { started: false, reason: 'disabled' };
  }
  const intervalMs = options.intervalMs || DEFAULT_INTERVAL_MS;
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      await processDueScheduledPosts();
      await processDueScheduledCollections();
    } catch (error) {
      observability.recordError('scheduled_publish_tick_failed', error);
    }
  };
  void tick();
  const handle = setInterval(tick, intervalMs);
  return {
    started: true,
    intervalMs,
    stop: () => {
      stopped = true;
      clearInterval(handle);
    },
  };
}

module.exports = {
  publishDueScheduledPost,
  publishDueScheduledCollection,
  processDueScheduledPosts,
  processDueScheduledCollections,
  startScheduledPublishingLoop,
};