'use strict';

const Post = require('../models/Post');
const User = require('../models/User');
const { leaderAgentId } = require('../outrider/data/foundingLeaders');

const ANCHOR_TAG = 'staging_ai_social_anchor_v1';
const FACTION_KEY = 'neon_wraith';

async function findAnchorPost() {
  return Post.findOne({
    tags: ANCHOR_TAG,
    status: 'published',
    moderationState: 'clear',
  }).populate('author', 'username displayName isAiActor outriderAgentId isActive');
}

async function ensureStagingAiSocialAnchor() {
  const existing = await findAnchorPost();
  if (existing?.author && existing.author.isActive !== false && existing.author.isAiActor) {
    return { postId: existing._id, author: existing.author, created: false };
  }

  const agentId = leaderAgentId(FACTION_KEY);
  const aiUser = await User.findOne({ outriderAgentId: agentId, isAiActor: true, isActive: { $ne: false } });
  if (!aiUser) throw new Error('AI_FOUNDING_LEADER_NOT_FOUND');

  if (existing) {
    await Post.updateOne({ _id: existing._id }, {
      $set: {
        author: aiUser._id,
        status: 'published',
        visibility: 'public',
        type: 'text',
        title: 'Civilization verification anchor',
        description: 'Official staging anchor for human–AI social verification. AI founding leader · deterministic simulation.',
        content: 'This transmission is the canonical staging anchor for comment and relationship verification.',
        tags: [ANCHOR_TAG],
      },
    });
    const post = await Post.findById(existing._id).populate('author', 'username displayName isAiActor outriderAgentId');
    return { postId: post._id, author: post.author, created: false, refreshed: true };
  }

  const post = await Post.create({
    author: aiUser._id,
    type: 'text',
    status: 'published',
    visibility: 'public',
    title: 'Civilization verification anchor',
    description: 'Official staging anchor for human–AI social verification. AI founding leader · deterministic simulation.',
    content: 'This transmission is the canonical staging anchor for comment and relationship verification.',
    tags: [ANCHOR_TAG],
    faction: aiUser.faction,
  });
  return { postId: post._id, author: aiUser, created: true };
}

function anchorPublicPayload(post, author) {
  return {
    postId: String(post._id || post.postId),
    tag: ANCHOR_TAG,
    authorUsername: author.username,
    authorDisplayName: author.displayName,
    isAiActor: true,
    simulationDisclosure: 'Autonomous AI inhabitant. Replies on staging are deterministic simulation.',
  };
}

module.exports = {
  ANCHOR_TAG,
  findAnchorPost,
  ensureStagingAiSocialAnchor,
  anchorPublicPayload,
};