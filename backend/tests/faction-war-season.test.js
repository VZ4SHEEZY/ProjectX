'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const express = require('express');
const { getWarSeasonPreview } = require('../services/factionWarSeason');

let mongo;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

test.after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

test('war season preview is non-combat and progression-sourced', () => {
  const season = getWarSeasonPreview();
  assert.equal(season.combatEnabled, false);
  assert.equal(season.scoringSource, 'progression_projection');
});

test('season route bundles preview rules with standings', async () => {
  const router = require('../routes/factions');
  const app = express();
  app.use('/api/factions', router);
  const res = await request(app).get('/api/factions/civilization/season');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.season.combatEnabled, false);
  assert.ok(Array.isArray(res.body.data.standings.standings));
});