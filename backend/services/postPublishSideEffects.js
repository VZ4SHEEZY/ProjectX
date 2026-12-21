'use strict';

const User = require('../models/User');
const Notification = require('../models/Notification');

async function notifyFollowersNewPost(authorUser, postId) {
  const followers = await User.find({
    following: authorUser._id,
    'notificationSettings.newPost': true,
  }).select('_id');
  if (!followers.length) return;
  const notifications = followers.map((follower) => ({
    recipient: follower._id,
    sender: authorUser._id,
    type: 'new_post',
    post: postId,
    message: `${authorUser.displayName || authorUser.username} posted new content`,
  }));
  await Notification.insertMany(notifications);
}

async function enqueueCreationPublished(enqueue, userId, post, session) {
  await enqueue(
    {
      principal: 'user',
      eventType: 'creation.published',
      activityClass: 'CREATE',
      actorId: userId,
      beneficiaryId: userId,
      occurredAt: post.publishedAt || post.createdAt || new Date(),
      subject: { type: 'user', id: String(userId) },
      object: { type: 'post', id: String(post._id) },
      source: { objectType: 'post', objectId: post._id, transition: 'created', version: '1' },
    },
    session ? { session } : {},
  );
}

module.exports = { notifyFollowersNewPost, enqueueCreationPublished };