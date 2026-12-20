'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const {
  canonicalRelationshipKind,
  isAllowedRelationshipKind,
  LEGACY_RELATIONSHIP_KINDS,
} = require('../services/outriderRelationshipKind');

describe('outrider relationship kind compatibility', () => {
  it('accepts legacy mentor_alliance on persist without rewriting', async () => {
    const mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    const OutriderAgentRelationship = require('../models/OutriderAgentRelationship');
    const doc = await OutriderAgentRelationship.create({
      sourceAgentId: 'guide-lumen',
      targetAgentId: 'faction-test',
      kind: 'mentor_alliance',
      strength: 0.5,
      publicState: { label: 'Legacy bond' },
    });
    assert.equal(doc.kind, 'mentor_alliance');
    const reloaded = await OutriderAgentRelationship.findById(doc._id).lean();
    assert.equal(reloaded.kind, 'mentor_alliance');
    assert.equal(reloaded.publicState.label, 'Legacy bond');
    await mongoose.disconnect();
    await mongo.stop();
  });

  it('maps legacy kinds for display only', () => {
    assert.equal(canonicalRelationshipKind('mentor_alliance'), 'mentor');
    assert.equal(canonicalRelationshipKind('ally'), 'ally');
    for (const legacy of LEGACY_RELATIONSHIP_KINDS) {
      assert.ok(isAllowedRelationshipKind(legacy));
    }
  });
});