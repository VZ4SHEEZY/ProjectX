'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const request = require('supertest');

const serverSource = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const qaSource = fs.readFileSync(path.join(__dirname, '..', 'routes', 'qa.js'), 'utf8');

test('server mounts /api/qa only when QA_E2E_ENABLED and not production', () => {
  assert.match(serverSource, /QA_E2E_ENABLED === 'true' && process\.env\.NODE_ENV !== 'production'/);
});

test('platform-owner-bootstrap handler rejects production NODE_ENV', () => {
  assert.match(qaSource, /NODE_ENV === 'production'/);
});

test('bootstrap service refuses production environment', async () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const { bootstrapStagingPlatformOwner } = require('../services/stagingPlatformOwnerBootstrap');
    const result = await bootstrapStagingPlatformOwner({});
    assert.equal(result.ok, false);
    assert.match(result.error, /FORBIDDEN/);
  } finally {
    process.env.NODE_ENV = prev;
  }
});

test('QA router returns 404 without secret even when mounted', async () => {
  process.env.QA_E2E_SECRET = 'isolated-test-secret-value-32b';
  const qaRouter = require('../routes/qa');
  const app = express();
  app.use(express.json());
  app.use('/api/qa', qaRouter);
  const res = await request(app).post('/api/qa/seed').send({ runId: 'probe' });
  assert.equal(res.status, 404);
});