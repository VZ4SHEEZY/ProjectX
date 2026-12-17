'use strict';

const ProgressionOutbox = require('../../models/ProgressionOutbox');
const {
  PARTICIPATION_EARNING_RULES,
  SEPARATION_COPY,
  labelForEventType,
} = require('./participation-rules');
const { UNLOCKS } = require('./config');

const PIPELINE_WEIGHT = Object.freeze({
  'creation.published': 5,
  'engagement.received': 2,
  'relationship.formed': 1.5,
  'achievement.reached': 8,
  'economy.support.final': 3,
  'builder.adopted': 6,
});

async function getParticipationLedger(userId) {
  const beneficiaryId = String(userId);
  const [pending, processed, failed, recentRows] = await Promise.all([
    ProgressionOutbox.countDocuments({ 'event.beneficiaryId': beneficiaryId, status: 'pending' }),
    ProgressionOutbox.countDocuments({ 'event.beneficiaryId': beneficiaryId, status: 'processed' }),
    ProgressionOutbox.countDocuments({ 'event.beneficiaryId': beneficiaryId, status: 'failed' }),
    ProgressionOutbox.find({ 'event.beneficiaryId': beneficiaryId })
      .select('eventId status createdAt event.eventType event.activityClass')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const recentActivity = recentRows.map(row => ({
    eventId: row.eventId,
    status: row.status,
    occurredAt: row.createdAt,
    label: labelForEventType(row.event?.eventType),
    activityClass: row.event?.activityClass || null,
  }));

  const workerEnabled = process.env.PROGRESSION_OPERATIONS_ENABLED === 'true';
  const livePipeline = process.env.PROGRESSION_LIVE_PIPELINE_ENABLED === 'true'
    && process.env.CYBERDOPE_STAGING_PROGRESSION_LIVE === 'true'
    && process.env.NODE_ENV === 'staging';
  let pipelineEstimate = null;
  if (process.env.NODE_ENV === 'staging' && !workerEnabled && pending > 0) {
    const pendingRows = await ProgressionOutbox.find({
      'event.beneficiaryId': beneficiaryId,
      status: 'pending',
    })
      .select('event.eventType')
      .limit(200)
      .lean();
    const points = pendingRows.reduce(
      (sum, row) => sum + (PIPELINE_WEIGHT[row.event?.eventType] || 1),
      0,
    );
    pipelineEstimate = {
      pendingSignals: pending,
      approximatePoints: Math.round(points * 100) / 100,
      disclaimer: 'Estimated from queued signals while staging workers are off. Not a spendable balance.',
    };
  }

  const nextCosmeticUnlock = UNLOCKS[0];
  const firstSignalEarned = pending > 0 || processed > 0;
  const recognition = {
    nextCosmeticUnlock: {
      id: nextCosmeticUnlock.id,
      level: nextCosmeticUnlock.level,
      name: nextCosmeticUnlock.name,
      description: nextCosmeticUnlock.description,
    },
    firstSignalEarned,
    collectiveNote:
      'Faction war points and collective objectives are separate tallies—personal participation feeds your level and Studio unlocks.',
    hint: firstSignalEarned
      ? `You have ${pending + processed} participation signal(s) on record. Profile Studio unlocks apply when progression projection is available (staging may queue without live workers).`
      : 'Publish, comment, follow, or receive engagement to queue your first signal toward Signal Mark (L1).',
  };

  return {
    presentationVersion: 'participation-ledger-v1',
    beneficiaryId,
    recognition,
    safeguards: {
      duplicatePrevention: 'Each activity emits a stable eventId; duplicates return the existing outbox row.',
      antiAbuse: 'Velocity, reciprocal rings, sybil, and undisclosed bot signals diminish or reject rewards in policy evaluation.',
      workerState: workerEnabled && livePipeline ? 'live' : workerEnabled ? 'processing_queued' : 'queued_only',
    },
    counts: { pending, processed, failed },
    recentActivity,
    earningRules: PARTICIPATION_EARNING_RULES,
    separation: SEPARATION_COPY,
    pipelineEstimate,
  };
}

module.exports = Object.freeze({ getParticipationLedger });