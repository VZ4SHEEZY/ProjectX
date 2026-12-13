'use strict';

const crypto = require('crypto');
const User = require('../models/User');
const Faction = require('../models/Faction');
const FactionMembership = require('../models/FactionMembership');
const ProgressionProjection = require('../models/ProgressionProjection');
const { factionKey } = require('./factionBootstrap');
const { DEMO_CONTEXT_ID } = require('../progression/product/staging-demo');
const DEMO_POLICY = Object.freeze({
  policyId: 'staging-demonstration',
  policyVersion: 'demo-1',
  policyArtifactDigest: `sha256:${'d'.repeat(64)}`,
  evaluationGeneration: 'staging-demo-v1',
});

const DEFAULT_REVIEW_USERNAMES = ['qa_review52_primary'];
const DEFAULT_FACTION_NAMES = ['Neon Wraith', 'Nova Rift', 'Obsidian Pact', 'Chrome Legion', 'Binary Ghost'];

function demoCheckpointPersonal(contribution, specialties) {
  return {
    contribution,
    specialties,
    crossFactionInfluence: Math.min(12, Math.floor(contribution / 120)),
    stagingDemonstration: true,
  };
}

function upsertProjection(scope, subjectId, checkpoint, rebuiltAt = new Date()) {
  return ProgressionProjection.findOneAndUpdate(
    { scope, subjectId: String(subjectId), projectionContextId: DEMO_CONTEXT_ID },
    {
      $set: {
        ...DEMO_POLICY,
        scope,
        subjectId: String(subjectId),
        projectionContextId: DEMO_CONTEXT_ID,
        projectionContext: {
          stagingDemonstration: true,
          label: 'Seeded staging demonstration checkpoint — not live worker output',
        },
        checkpoint,
        rebuiltAt,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

async function resolveUsers(usernames) {
  const users = await User.find({ username: { $in: usernames } }).select('_id username isCreator').lean();
  const found = new Map(users.map(user => [user.username, user]));
  const missing = usernames.filter(name => !found.has(name));
  return { users, found, missing };
}

async function seedStagingProgressionDemo(options = {}) {
  const usernames = options.usernames?.length ? options.usernames : DEFAULT_REVIEW_USERNAMES;
  const factionNames = options.factionNames?.length ? options.factionNames : DEFAULT_FACTION_NAMES;
  const { users, found, missing } = await resolveUsers(usernames);
  if (!users.length && missing.length === usernames.length) {
    return { ok: false, error: 'NO_TARGET_USERS', missing };
  }

  const personalSeeded = [];
  const contributorTotals = new Map();

  for (const [index, username] of usernames.entries()) {
    const user = found.get(username);
    if (!user) continue;
    const membership = await FactionMembership.findOne({ user: user._id, status: 'active' })
      .populate('faction', 'key name')
      .lean();
    const contribution = 820 + index * 95;
    const specialties = {
      creation: 14 + index,
      social: 9 + index,
      community: 6 + index,
      exploration: 4 + index,
      ...(user.isCreator ? { creator: 11 + index } : {}),
    };
    await upsertProjection('personal', user._id, demoCheckpointPersonal(contribution, specialties));
    personalSeeded.push({ userId: user._id.toString(), username, contribution });
    if (membership?.faction?.key) {
      const key = membership.faction.key;
      const prior = contributorTotals.get(key) || { total: 0, contributors: {}, name: membership.faction.name };
      prior.total += contribution * 0.22;
      prior.contributors[String(user._id)] = Math.round(contribution * 0.22 * 10) / 10;
      contributorTotals.set(key, prior);
    }
  }

  const factions = await Faction.find({ name: { $in: factionNames } }).select('key name').lean();
  const factionSeeded = [];
  const rebuiltAt = new Date();
  for (const faction of factions) {
    const extra = contributorTotals.get(faction.key);
    const baseTotal = 1800 + factionSeeded.length * 240;
    const checkpoint = {
      total: Math.round((baseTotal + (extra?.total || 0)) * 100) / 100,
      contributors: extra?.contributors || {},
      stagingDemonstration: true,
    };
    if (!Object.keys(checkpoint.contributors).length) {
      const filler = personalSeeded[0];
      if (filler) checkpoint.contributors[filler.userId] = 42.5;
    }
    await upsertProjection('faction', faction.key, checkpoint, rebuiltAt);
    factionSeeded.push({ key: faction.key, name: faction.name, total: checkpoint.total });
  }

  for (const name of factionNames) {
    if (!factions.some(f => f.name === name)) {
      const key = factionKey(name);
      const checkpoint = { total: 960, contributors: {}, stagingDemonstration: true };
      await upsertProjection('faction', key, checkpoint, rebuiltAt);
      factionSeeded.push({ key, name, total: checkpoint.total, synthesizedKey: true });
    }
  }

  return {
    ok: true,
    contextId: DEMO_CONTEXT_ID,
    personal: personalSeeded,
    factions: factionSeeded,
    missingUsernames: missing,
    note: 'Demonstration projections only; PROGRESSION_OPERATIONS_ENABLED remains off on staging.',
  };
}

async function removeStagingProgressionDemo(contextId = DEMO_CONTEXT_ID) {
  const result = await ProgressionProjection.deleteMany({ projectionContextId: contextId });
  return { deleted: result.deletedCount, contextId };
}

module.exports = {
  seedStagingProgressionDemo,
  removeStagingProgressionDemo,
};