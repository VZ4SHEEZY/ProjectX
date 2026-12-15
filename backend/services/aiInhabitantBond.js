'use strict';

const AiInhabitantBond = require('../models/AiInhabitantBond');
const OutriderWorldEvent = require('../models/OutriderWorldEvent');
const { CONTRACT_VERSION } = require('../outrider/contracts');

const DM_RATE_WINDOW_MS = 60_000;
const DM_RATE_MAX = 2;

function familiarityTier(score) {
  if (score >= 75) return 'trusted';
  if (score >= 40) return 'familiar';
  if (score >= 15) return 'acquainted';
  return 'new';
}

async function getOrCreateBond(humanUserId, aiUser, agentId = '') {
  let bond = await AiInhabitantBond.findOne({ humanUser: humanUserId, aiUser: aiUser._id });
  if (!bond) {
    bond = await AiInhabitantBond.create({
      humanUser: humanUserId,
      aiUser: aiUser._id,
      agentId: agentId || aiUser.outriderAgentId || '',
    });
  } else if (agentId && !bond.agentId) {
    bond.agentId = agentId;
    await bond.save();
  }
  return bond;
}

async function recordBondInteraction({
  humanUserId,
  aiUser,
  kind,
  publicSummary,
  agentId,
  canonicalRef,
  recordWorldEvent = true,
}) {
  const bond = await getOrCreateBond(humanUserId, aiUser, agentId);
  const bump = kind === 'dm' ? 2 : 1;
  bond.interactionCount += 1;
  bond.familiarity = Math.min(100, bond.familiarity + bump);
  bond.lastInteractionAt = new Date();
  bond.lastInteractionKind = kind;
  if (publicSummary) bond.publicSummary = publicSummary.slice(0, 500);
  await bond.save();

  if (recordWorldEvent && bond.agentId) {
    const eventId = `evt_${canonicalRef || bond._id}_${Date.now()}`;
    try {
      await OutriderWorldEvent.create({
        eventId,
        contractVersion: CONTRACT_VERSION,
        eventType: 'cyberdope.activity.mirrored',
        spaceId: 'cyberdope-social',
        actorAgentIds: [bond.agentId],
        visibility: 'public',
        occurredAt: new Date(),
        payload: {
          activityKind: `relationship.${kind}`,
          canonicalRef,
          narrative: publicSummary,
          familiarity: bond.familiarity,
          simulated: true,
          bondId: String(bond._id),
        },
      });
    } catch {
      /* append-only race */
    }
  }
  return bond;
}

async function hasRepliedToComment(bond, commentId) {
  const full = await AiInhabitantBond.findById(bond._id).select('+repliedCommentIds');
  return full.repliedCommentIds.some(id => id === String(commentId));
}

async function markCommentReplied(bond, commentId) {
  await AiInhabitantBond.updateOne(
    { _id: bond._id },
    { $addToSet: { repliedCommentIds: String(commentId) } },
  );
}

async function dmRateLimited(bond) {
  const full = await AiInhabitantBond.findById(bond._id);
  const now = Date.now();
  if (!full.dmWindowStartedAt || now - full.dmWindowStartedAt.getTime() > DM_RATE_WINDOW_MS) {
    full.dmWindowStartedAt = new Date();
    full.dmRepliesInWindow = 0;
  }
  if (full.dmRepliesInWindow >= DM_RATE_MAX) return true;
  full.dmRepliesInWindow += 1;
  await full.save();
  return false;
}

function publicBondView(bond, aiUser) {
  return {
    aiUserId: String(bond.aiUser),
    username: aiUser?.username,
    displayName: aiUser?.displayName,
    familiarity: bond.familiarity,
    familiarityTier: familiarityTier(bond.familiarity),
    interactionCount: bond.interactionCount,
    lastInteractionAt: bond.lastInteractionAt,
    publicSummary: bond.publicSummary,
    simulationDisclosure: 'Staging uses deterministic AI simulation until dedicated inference is authorized.',
  };
}

async function listBondsForHuman(humanUserId, limit = 20) {
  const bonds = await AiInhabitantBond.find({ humanUser: humanUserId })
    .sort({ lastInteractionAt: -1 })
    .limit(limit)
    .lean();
  return bonds;
}

module.exports = {
  familiarityTier,
  getOrCreateBond,
  recordBondInteraction,
  hasRepliedToComment,
  markCommentReplied,
  dmRateLimited,
  publicBondView,
  listBondsForHuman,
  DM_RATE_MAX,
  DM_RATE_WINDOW_MS,
};