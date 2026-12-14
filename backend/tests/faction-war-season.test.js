'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const express = require('express');
const { resolveWarSeason, getWarSeasonPreview } = require('../services/factionWarSeason');
const { seedStagingWarSeasonPreview } = require('../services/stagingWarSeasonSeed');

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

test('resolveWarSeason reads persisted preview document', async () => {
  await seedStagingWarSeasonPreview();
  const season = await resolveWarSeason();
  assert.equal(season.seasonId, 'civilization-preview-v1');
  assert.equal(season.dataSource, 'staging_demonstration');
});

test('season route bundles preview rules with standings', async () => {
  await seedStagingWarSeasonPreview();
  const router = require('../routes/factions');
  const app = express();
  app.use('/api/factions', router);
  const res = await request(app).get('/api/factions/civilization/season');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.season.combatEnabled, false);
  assert.ok(Array.isArray(res.body.data.standings.standings));
  assert.equal(res.body.data.rulesVersion, '5b-preview-1');
  assert.ok(Array.isArray(res.body.data.calendar) && res.body.data.calendar.length >= 1);
  assert.ok(Array.isArray(res.body.data.weekly.leaderboard));
});

test('calendar resolves an active observation week for preview seed', async () => {
  await seedStagingWarSeasonPreview();
  const season = await resolveWarSeason();
  const { buildCalendarWeeks, resolveCurrentWeek } = require('../services/factionWarSeasonCalendar');
  const weeks = buildCalendarWeeks(season);
  const current = resolveCurrentWeek(season);
  assert.ok(weeks.length >= 4);
  assert.ok(current);
  assert.ok(['active', 'closed', 'scheduled'].includes(current.status));
});