#!/usr/bin/env node
'use strict';
/**
 * Staging read-only: prove AI bonds, agent relationships, and social anchor persist in Mongo.
 * Safe across API process restarts — compares against deployment/staging/ai-memory-baseline.json.
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const SERVICE = 'srv-dahgb0vqj5pc73ajc9sg';
const BASELINE = path.join(__dirname, '../../deployment/staging/ai-memory-baseline.json');

async function stagingMongoUri() {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI;
  const renderKey = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key'), 'utf8').trim();
  const res = await fetch(`https://api.render.com/v1/services/${SERVICE}/env-vars?limit=100`, {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  const uri = rows.find(row => row.envVar?.key === 'MONGODB_URI')?.envVar?.value;
  if (!uri) throw new Error('MONGODB_URI not found');
  return uri;
}

async function main() {
  await mongoose.connect(await stagingMongoUri());
  const AiInhabitantBond = require('../models/AiInhabitantBond');
  const OutriderAgentRelationship = require('../models/OutriderAgentRelationship');
  const OutriderWorldEvent = require('../models/OutriderWorldEvent');
  const Post = require('../models/Post');
  const { ANCHOR_TAG } = require('../services/stagingAiSocialAnchor');

  const [bondCount, relationshipCount, anchorPost, bondSample] = await Promise.all([
    AiInhabitantBond.countDocuments(),
    OutriderAgentRelationship.countDocuments(),
    Post.findOne({ tags: ANCHOR_TAG, status: 'published' }).select('_id createdAt').lean(),
    AiInhabitantBond.findOne().sort({ familiarity: -1 }).select('familiarity interactionCount updatedAt').lean(),
  ]);

  const civilizationEvents = await OutriderWorldEvent.countDocuments({
    eventType: { $in: ['faction.agent_contribution', 'cyberdope.activity.mirrored', 'outrider.objective.updated'] },
  });

  const snapshot = {
    collectedAt: new Date().toISOString(),
    bondCount,
    relationshipCount,
    civilizationEventCount: civilizationEvents,
    anchorPostId: anchorPost ? String(anchorPost._id) : null,
    topBondFamiliarity: bondSample?.familiarity ?? 0,
    topBondInteractions: bondSample?.interactionCount ?? 0,
  };

  let baseline = null;
  if (fs.existsSync(BASELINE)) {
    baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  }

  const gaps = [];
  if (!anchorPost) gaps.push('missing_social_anchor_post');
  if (bondCount < 1) gaps.push('no_ai_inhabitant_bonds');
  if (baseline) {
    if (bondCount < baseline.bondCount) gaps.push('bond_count_regressed');
    if (relationshipCount < baseline.relationshipCount) gaps.push('agent_relationship_count_regressed');
    if (baseline.anchorPostId && anchorPost && baseline.anchorPostId !== String(anchorPost._id)) {
      gaps.push('anchor_post_id_changed');
    }
    if (bondSample && baseline.topBondFamiliarity > bondSample.familiarity) {
      gaps.push('top_bond_familiarity_regressed');
    }
  } else {
    fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
    fs.writeFileSync(BASELINE, `${JSON.stringify(snapshot, null, 2)}\n`);
  }

  if (!baseline || gaps.length === 0) {
    fs.writeFileSync(BASELINE, `${JSON.stringify(snapshot, null, 2)}\n`);
  }

  const result = { ok: gaps.length === 0, snapshot, baselineLoaded: Boolean(baseline), gaps };
  console.log(JSON.stringify(result, null, 2));
  await mongoose.disconnect();
  process.exit(result.ok ? 0 : 1);
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});