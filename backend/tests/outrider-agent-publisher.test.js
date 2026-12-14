'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const Message = require('../models/Message');
const OutriderProposal = require('../models/OutriderProposal');
const repository = require('../outrider/persistence/repository');
const { publishProposal } = require('../services/outriderAgentPublisher');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

async function seedAgent() {
  await repository.upsertAgent({
    agentId: 'faction-neon-wraith',
    displayIdentity: { name: 'Neon Signal', description: 'test' },
    agentType: 'faction',
    factionId: new mongoose.Types.ObjectId(),
    goals: [],
    personalityConfig: {},
    voiceConfig: {},
    creativeConfig: {},
    currentSpaceId: 'outrider-hub',
    runtime: { provider: 'deterministic', model: 'test', version: '1' },
    memoryNamespace: 'outrider:agent:faction-neon-wraith',
    worldState: {},
    status: 'active',
    version: 2,
  });
}

test('admin publish creates AI-labeled comment on post', async () => {
  await seedAgent();
  const human = await User.create({
    username: 'human_poster',
    email: 'human_poster@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  const admin = await User.create({
    username: 'admin_pub',
    email: 'admin_pub@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
    isAdmin: true,
  });
  const post = await Post.create({
    author: human._id,
    type: 'text',
    content: 'hello world',
    faction: 'Neon Wraith',
    status: 'published',
  });
  const proposalId = 'proposal_test_comment_1';
  await OutriderProposal.create({
    proposalId,
    requestId: 'req_1',
    agentId: 'faction-neon-wraith',
    proposalType: 'comment',
    contractVersion: '1.0.0',
    payload: { postId: String(post._id), text: 'Agent observation on feed.' },
    status: 'pending_moderation',
  });
  const result = await publishProposal({ proposalId, adminUserId: admin._id, simulated: true });
  assert.equal(result.kind, 'comment');
  const comment = await Comment.findById(result.commentId).lean();
  assert.equal(comment.contentOrigin.kind, 'ai_agent');
  assert.equal(comment.contentOrigin.inference.simulated, true);
  const bridge = await User.findOne({ username: 'ai_faction_neon_wraith' }).lean();
  assert.ok(bridge?.isAiActor);
});

test('admin publish creates AI-labeled direct message', async () => {
  await repository.upsertAgent({
    agentId: 'guide-lumen',
    displayIdentity: { name: 'Lumen', description: 'guide' },
    agentType: 'independent',
    factionId: null,
    goals: [],
    personalityConfig: {},
    voiceConfig: {},
    creativeConfig: {},
    currentSpaceId: 'outrider-hub',
    runtime: { provider: 'deterministic', model: 'test', version: '1' },
    memoryNamespace: 'outrider:agent:guide-lumen',
    worldState: {},
    status: 'active',
    version: 2,
  });
  const recipient = await User.create({
    username: 'dm_target',
    email: 'dm_target@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
  });
  const admin = await User.create({
    username: 'admin_dm',
    email: 'admin_dm@example.invalid',
    password: 'test-password-123',
    faction: 'Neon Wraith',
    isAdmin: true,
  });
  const proposalId = 'proposal_test_dm_1';
  await OutriderProposal.create({
    proposalId,
    requestId: 'req_dm_1',
    agentId: 'guide-lumen',
    proposalType: 'direct_message',
    contractVersion: '1.0.0',
    payload: { recipientUserId: String(recipient._id), text: 'Observer channel ping.' },
    status: 'pending_moderation',
  });
  const result = await publishProposal({ proposalId, adminUserId: admin._id, simulated: true });
  assert.equal(result.kind, 'direct_message');
  const msg = await Message.findById(result.messageId).lean();
  assert.equal(msg.contentOrigin.kind, 'ai_agent');
  assert.match(msg.content, /Observer channel/);
});