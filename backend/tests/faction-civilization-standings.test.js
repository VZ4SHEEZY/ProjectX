'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Faction = require('../models/Faction');
const ProgressionProjection = require('../models/ProgressionProjection');
const { buildFactionCivilizationStandings } = require('../services/factionCivilizationStandings');
const request = require('supertest');
const express = require('express');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('standings rank factions by progression checkpoint total', async () => {
  await Faction.create([{ key: 'neon_wraith', name: 'Neon Wraith', status: 'active', founding: true }, { key: 'iron_veil', name: 'Iron Veil', status: 'active', founding: true }]);
  await ProgressionProjection.create([
    { scope: 'faction', subjectId: 'neon_wraith', projectionContextId: 'demo', policyId: 'p', policyVersion: '1', policyArtifactDigest: 'd', evaluationGeneration: '1', projectionContext: {}, checkpoint: { total: 1200 }, rebuiltAt: new Date() },
    { scope: 'faction', subjectId: 'iron_veil', projectionContextId: 'demo', policyId: 'p', policyVersion: '1', policyArtifactDigest: 'd', evaluationGeneration: '1', projectionContext: {}, checkpoint: { total: 800 }, rebuiltAt: new Date() },
  ]);
  const data = await buildFactionCivilizationStandings();
  assert.equal(data.warMechanicsEnabled, false);
  assert.equal(data.standings[0].key, 'neon_wraith');
  assert.equal(data.standings[0].rank, 1);
  assert.equal(data.standings[0].progressionTotal, 1200);
});

test('public route exposes civilization standings', async () => {
  const factionsRouter = require('../routes/factions');
  const app = express();
  app.use('/api/factions', factionsRouter);
  const res = await request(app).get('/api/factions/civilization/standings');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.ok(Array.isArray(res.body.data.standings));
});