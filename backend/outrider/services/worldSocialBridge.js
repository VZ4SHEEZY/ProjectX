'use strict';

const { CONTRACT_VERSION } = require('../contracts');
const { OutriderWorldService } = require('./worldService');
const crypto = require('crypto');

/**
 * Projects CyberDope-visible AI activity into Outrider world history (read-only on CyberDope side).
 */
async function recordCyberdopeActivityMirror({ repository, agentId, activityKind, canonicalRef, metadata = {} }) {
  const world = new OutriderWorldService(repository);
  const agent = await repository.findAgent(agentId);
  if (!agent) return null;
  const eventId = `evt_${crypto.randomUUID()}`;
  await world.recordEvent({
    eventId,
    contractVersion: CONTRACT_VERSION,
    eventType: 'cyberdope.activity.mirrored',
    spaceId: agent.currentSpaceId || 'outrider-hub',
    actorAgentIds: [agentId],
    visibility: 'public',
    occurredAt: new Date().toISOString(),
    payload: { activityKind, canonicalRef, simulated: metadata.simulated !== false, ...metadata },
  });
  return eventId;
}

module.exports = { recordCyberdopeActivityMirror };