'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { probeHealth, waitForStagingApiReady, fetchStagingJson } = require('../scripts/lib/staging-api-wake');

test('waitForStagingApiReady resolves on first 200', async () => {
  const original = global.fetch;
  let calls = 0;
  global.fetch = async () => {
    calls += 1;
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify({ revision: 'abc', status: 'OK' }),
    };
  };
  try {
    const result = await waitForStagingApiReady({ apiOrigin: 'https://example.test', log: false, intervalMs: 1 });
    assert.equal(result.ready, true);
    assert.equal(calls, 1);
  } finally {
    global.fetch = original;
  }
});

test('fetchStagingJson retries on hibernate 503 then succeeds', async () => {
  const original = global.fetch;
  let calls = 0;
  global.fetch = async (url) => {
    calls += 1;
    if (url.includes('/api/health')) {
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () => '{}',
      };
    }
    if (calls <= 2) {
      return {
        ok: false,
        status: 503,
        headers: { get: (k) => (k === 'x-render-routing' ? 'hibernate-wake-error' : null) },
        text: async () => '',
        json: async () => ({}),
      };
    }
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      json: async () => ({ data: [] }),
    };
  };
  try {
    const result = await fetchStagingJson('/api/foo', {
      apiOrigin: 'https://example.test',
      maxAttempts: 4,
      intervalMs: 1,
    });
    assert.equal(result.ok, true);
    assert.ok(calls >= 3);
  } finally {
    global.fetch = original;
  }
});

test('probeHealth records routing header', async () => {
  const original = global.fetch;
  global.fetch = async () => ({
    ok: false,
    status: 503,
    headers: { get: (k) => (k === 'x-render-routing' ? 'hibernate-wake-error' : null) },
    text: async () => '',
  });
  try {
    const row = await probeHealth('https://example.test');
    assert.equal(row.status, 503);
    assert.equal(row.routing, 'hibernate-wake-error');
  } finally {
    global.fetch = original;
  }
});