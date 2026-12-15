'use strict';

const crypto = require('crypto');
const Comment = require('../models/Comment');
const Post = require('../models/Post');
const Message = require('../models/Message');
const User = require('../models/User');
const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const { CONTRACT_VERSION } = require('../outrider/contracts');
const { leaderAgentId } = require('../outrider/data/foundingLeaders');
const { keyFor } = require('./factionCatalog');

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

async function recordInteractionMemory({ agentId, factionKey, kind, canonicalRef, narrative }) {
  if (!agentId) return;
  const eventId = `evt_${crypto.randomUUID()}`;
  try {
    await OutriderWorldEvent.create({
      eventId,
      contractVersion: CONTRACT_VERSION,
      eventType: 'cyberdope.activity.mirrored',
      spaceId: 'cyberdope-social',
      actorAgentIds: [agentId],
      visibility: 'public',
      occurredAt: new Date(),
      payload: {
        factionKey: factionKey || null,
        activityKind: `human_ai.${kind}`,
        canonicalRef,
        narrative,
        simulated: true,
      },
    });
  } catch {
    /* duplicate or append-only race — memory is best-effort */
  }
}

async function maybeReplyToCommentOnAiPost({ post, comment, humanUserId }) {
  if (!boundedAiSocialEnabled()) return null;
  const author = await User.findById(post.author).select('isAiActor outriderAgentId username aiEntityRole faction');
  if (!author?.isAiActor) return null;
  if (String(author._id) === String(humanUserId)) return null;
  if (comment.parentComment) return null;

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
  await recordInteractionMemory({
    agentId: author.outriderAgentId || (factionKey ? leaderAgentId(factionKey) : null),
    factionKey,
    kind: 'comment_reply',
    canonicalRef: `comment:${reply._id}`,
    narrative: line,
  });
  return reply;
}

async function maybeReplyToDm({ humanUser, recipient, inboundMessage }) {
  if (!boundedAiSocialEnabled()) return null;
  if (!recipient?.isAiActor) return null;
  if (String(recipient._id) === String(humanUser._id)) return null;

  const recentAiReplies = await Message.countDocuments({
    sender: recipient._id,
    recipient: humanUser._id,
    createdAt: { $gte: new Date(Date.now() - 60_000) },
  });
  if (recentAiReplies >= 2) return null;

  const line = pickLine(DM_TEMPLATES, String(inboundMessage._id), recipient.username);
  const reply = await Message.create({
    sender: recipient._id,
    recipient: humanUser._id,
    content: `${line} · [AI simulation]`,
    isVanishing: true,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await recordInteractionMemory({
    agentId: recipient.outriderAgentId,
    factionKey: null,
    kind: 'dm_reply',
    canonicalRef: `message:${reply._id}`,
    narrative: line,
  });
  return reply;
}

module.exports = {
  boundedAiSocialEnabled,
  maybeReplyToCommentOnAiPost,
  maybeReplyToDm,
};