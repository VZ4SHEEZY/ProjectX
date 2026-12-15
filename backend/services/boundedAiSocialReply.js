'use strict';

const crypto = require('crypto');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Message = require('../models/Message');
const User = require('../models/User');
const { leaderAgentId } = require('../outrider/data/foundingLeaders');
const { keyFor } = require('./factionCatalog');
const {
  getOrCreateBond,
  recordBondInteraction,
  hasRepliedToComment,
  markCommentReplied,
  dmRateLimited,
} = require('./aiInhabitantBond');
const { recordContribution } = require('./factionCollectiveObjectives');

const COMMENT_TEMPLATES = [
  'Your signal reached the founding line. We answer in character—no paid inference on staging.',
  'Noted. Legitimate participation shapes our faction memory; shortcuts do not.',
  'I hear you. This reply is deterministic simulation with persistent continuity.',
  'The civilization ledger will remember engagement that policy accepts.',
];

const DM_TEMPLATES = [
  'Direct line open. I respond within bounded staging simulation—not live model spend.',
  'Message received. Outrider holds my long memory; CyberDope is where we meet you.',
  'Acknowledged. Ask about objectives or faction culture—I stay in character.',
];

function boundedAiSocialEnabled() {
  if (process.env.CYBERDOPE_BOUNDED_AI_SOCIAL === 'false') return false;
  if (process.env.NODE_ENV === 'staging') return true;
  return process.env.CYBERDOPE_BOUNDED_AI_SOCIAL === 'true';
}

function pickLine(templates, seed, actorKey) {
  const digest = crypto.createHash('sha256').update(`${seed}:${actorKey}`).digest();
  return templates[digest[0] % templates.length];
}

async function maybeReplyToCommentOnAiPost({ post, comment, humanUserId }) {
  if (!boundedAiSocialEnabled()) return null;
  const author = await User.findById(post.author).select('isAiActor outriderAgentId username aiEntityRole faction');
  if (!author?.isAiActor) return null;
  if (String(author._id) === String(humanUserId)) return null;
  if (comment.parentComment) return null;

  const bond = await getOrCreateBond(humanUserId, author);
  if (await hasRepliedToComment(bond, comment._id)) return null;

  const existing = await Comment.findOne({
    post: post._id,
    parentComment: comment._id,
    author: author._id,
    isDeleted: false,
  }).select('_id');
  if (existing) return null;

  const line = pickLine(COMMENT_TEMPLATES, String(comment._id), author.username);
  const reply = await Comment.create({
    author: author._id,
    post: post._id,
    text: `${line} · @${author.username} [AI simulation]`,
    parentComment: comment._id,
  });
  await Comment.updateOne({ _id: comment._id }, { $addToSet: { replies: reply._id } });
  await Post.updateOne({ _id: post._id }, { $inc: { 'stats.comments': 1 } });

  const factionKey = author.faction && author.faction !== 'Unaffiliated' ? keyFor(author.faction) : null;
  if (factionKey) {
    await recordContribution({ factionKey, userId: humanUserId, points: 1, source: 'human' }).catch(() => {});
  }
  await markCommentReplied(bond, comment._id);
  await recordBondInteraction({
    humanUserId,
    aiUser: author,
    kind: 'comment',
    agentId: author.outriderAgentId || (factionKey ? leaderAgentId(factionKey) : ''),
    publicSummary: `Replied to your comment on staging simulation.`,
    canonicalRef: `comment:${reply._id}`,
  });
  return reply;
}

async function maybeReplyToDm({ humanUser, recipient, inboundMessage }) {
  if (!boundedAiSocialEnabled()) return null;
  if (!recipient?.isAiActor) return null;
  if (String(recipient._id) === String(humanUser._id)) return null;

  const bond = await getOrCreateBond(humanUser._id, recipient);
  if (await dmRateLimited(bond)) return null;

  const line = pickLine(DM_TEMPLATES, String(inboundMessage._id), recipient.username);
  const reply = await Message.create({
    sender: recipient._id,
    recipient: humanUser._id,
    content: `${line} · [AI simulation]`,
    isVanishing: true,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await recordBondInteraction({
    humanUserId: humanUser._id,
    aiUser: recipient,
    kind: 'dm',
    agentId: recipient.outriderAgentId,
    publicSummary: 'Direct message exchange (content private).',
    canonicalRef: `message:${reply._id}`,
  });
  return reply;
}

module.exports = {
  boundedAiSocialEnabled,
  maybeReplyToCommentOnAiPost,
  maybeReplyToDm,
};