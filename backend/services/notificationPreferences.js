'use strict';

const User = require('../models/User');

const TYPE_TO_SETTING = {
  follow: 'follows',
  like: 'likes',
  comment: 'comments',
  reply: 'comments',
  mention: 'comments',
  message: 'messages',
  tip: 'tips',
  new_subscriber: 'newPost',
  faction_win: 'newPost',
  faction_update: 'newPost',
  rank_up: 'newPost',
  top_post: 'newPost',
};

async function recipientAllowsNotification(recipientId, type) {
  const key = TYPE_TO_SETTING[type];
  if (!key) return true;
  const user = await User.findById(recipientId).select('notificationSettings').lean();
  if (!user?.notificationSettings) return true;
  const value = user.notificationSettings[key];
  return value !== false;
}

module.exports = { TYPE_TO_SETTING, recipientAllowsNotification };