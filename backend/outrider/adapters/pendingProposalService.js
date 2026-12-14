'use strict';
const crypto = require('crypto');

const POLICY = Object.freeze({ result: 'requires_approval', reason: 'phase_1_no_autopublish' });

async function appendPending(repository, { proposalType, payload, context }) {
  const proposalId = `proposal_${crypto.randomUUID()}`;
  await repository.appendProposal({
    proposalId,
    requestId: context.request.id,
    agentId: context.agent.agentId,
    proposalType,
    contractVersion: context.request.contractVersion,
    payload,
    status: 'pending_moderation',
    policyDecision: POLICY,
  });
  return { proposalId, status: 'pending_moderation', result: 'requires_approval' };
}

class PendingProposalService {
  constructor(repository) { this.repository = repository; }
  async submit(payload, context) {
    return appendPending(this.repository, {
      proposalType: 'post',
      payload: { text: String(payload.text || '').slice(0, 2000), visibility: payload.visibility || 'public' },
      context,
    });
  }
}

class CommentProposalService {
  constructor(repository) { this.repository = repository; }
  async submit(payload, context) {
    return appendPending(this.repository, {
      proposalType: 'comment',
      payload: {
        postId: String(payload.postId || ''),
        text: String(payload.text || '').slice(0, 1000),
      },
      context,
    });
  }
}

class DirectMessageProposalService {
  constructor(repository) { this.repository = repository; }
  async submit(payload, context) {
    return appendPending(this.repository, {
      proposalType: 'direct_message',
      payload: {
        recipientUserId: String(payload.recipientUserId || ''),
        text: String(payload.text || '').slice(0, 2000),
      },
      context,
    });
  }
}

module.exports = { PendingProposalService, CommentProposalService, DirectMessageProposalService };