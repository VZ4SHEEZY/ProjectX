'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { publishedFeedMongoFilter, isFutureScheduledPost } = require('../services/postVisibilityQuery');
const { resolvePublishState } = require('../services/postPublishState');

test('publishedFeedMongoFilter excludes scheduled drafts', () => {
  const filter = publishedFeedMongoFilter();
  assert.equal(filter.status, 'published');
  assert.deepEqual(filter.scheduleStatus, { $nin: ['scheduled'] });
});

test('isFutureScheduledPost detects withheld schedule', () => {
  const future = new Date(Date.now() + 60_000);
  assert.equal(isFutureScheduledPost({ scheduleStatus: 'scheduled', scheduledFor: future }), true);
  assert.equal(isFutureScheduledPost({ scheduleStatus: 'scheduled', scheduledFor: new Date(Date.now() - 1000) }), false);
});

test('resolvePublishState schedules without publishing', () => {
  const future = new Date(Date.now() + 3600_000).toISOString();
  const state = resolvePublishState({ status: 'published', scheduledFor: future });
  assert.equal(state.status, 'draft');
  assert.equal(state.scheduleStatus, 'scheduled');
  assert.equal(state.publishNow, false);
  assert.equal(state.isPublished, false);
});

test('resolvePublishState draft skips progression', () => {
  const state = resolvePublishState({ status: 'draft' });
  assert.equal(state.publishNow, false);
  assert.equal(state.status, 'draft');
});

test('resolvePublishState immediate publish', () => {
  const state = resolvePublishState({ status: 'published' });
  assert.equal(state.publishNow, true);
  assert.equal(state.status, 'published');
});

test('resolvePublishState preserves archived status', () => {
  const state = resolvePublishState({ status: 'archived' });
  assert.equal(state.status, 'archived');
  assert.equal(state.publishNow, false);
  assert.equal(state.isPublished, false);
});

test('scheduled posts deny strangers via canViewPost', async () => {
  const mongoose = require('mongoose');
  const Block = require('../models/Block');
  const Follow = require('../models/Follow');
  const Friendship = require('../models/Friendship');
  const User = require('../models/User');
  const { canViewPost } = require('../services/accessPolicy');
  Block.exists = async () => null;
  Follow.exists = async () => null;
  Friendship.exists = async () => null;
  User.exists = async () => null;
  const ownerId = new mongoose.Types.ObjectId();
  const future = new Date(Date.now() + 3600_000);
  const post = {
    author: ownerId,
    status: 'draft',
    scheduleStatus: 'scheduled',
    scheduledFor: future,
    visibility: 'public',
    mediaUrl: 'https://synthetic.cyberdope.test/restricted/scheduled.jpg',
  };
  const owner = { _id: ownerId, profilePrivacy: 'public', isActive: true };
  const stranger = { _id: new mongoose.Types.ObjectId() };
  const view = await canViewPost(stranger, post, owner);
  assert.equal(view.allowed, false);
});