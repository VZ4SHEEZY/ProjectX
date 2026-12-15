#!/usr/bin/env node
'use strict';
/**
 * Compare hosted staging inventory to deployment/staging/known-good-inventory.json minimums.
 * Optionally probes demonstration media URLs. Does not mutate staging data.
 */
const fs = require('fs');
const path = require('path');
const { waitForStagingApiReady, DEFAULT_API } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || DEFAULT_API;
const BASELINE = path.join(__dirname, '../../deployment/staging/known-good-inventory.json');

async function resolveQaSecret() {
  if (process.env.QA_E2E_SECRET) return process.env.QA_E2E_SECRET;
  const renderKeyPath = path.join(process.env.HOME, '.local/share/cybot/secrets/render-api-key');
  const renderKey = fs.readFileSync(renderKeyPath, 'utf8').trim();
  const res = await fetch('https://api.render.com/v1/services/srv-dahgb0vqj5pc73ajc9sg/env-vars?limit=100', {
    headers: { Authorization: `Bearer ${renderKey}` },
  });
  const rows = await res.json();
  return rows.find(row => row.envVar?.key === 'QA_E2E_SECRET')?.envVar?.value;
}

function walkMinimums(node, inventoryNode, prefix, gaps) {
  if (node === null || typeof node !== 'object' || Array.isArray(node)) return;
  for (const [key, minVal] of Object.entries(node)) {
    const pathKey = prefix ? `${prefix}.${key}` : key;
    const actual = inventoryNode?.[key];
    if (typeof minVal === 'number') {
      const num = Number(actual);
      if (!Number.isFinite(num) || num < minVal) {
        gaps.push({ path: pathKey, minimum: minVal, actual: Number.isFinite(num) ? num : actual });
      }
    } else if (typeof minVal === 'object') {
      walkMinimums(minVal, actual, pathKey, gaps);
    }
  }
}

async function probeMedia(urls) {
  const results = [];
  for (const url of urls) {
    const t0 = Date.now();
    try {
      let res = await fetch(url, { method: 'GET', headers: { Range: 'bytes=0-0' }, signal: AbortSignal.timeout(20_000) });
      const ok = res.ok || res.status === 206 || res.status === 403;
      results.push({ url, ok, status: res.status, durationMs: Date.now() - t0, note: res.status === 403 ? 'cdn_forbids_range_but_reachable' : undefined });
    } catch (error) {
      results.push({ url, ok: false, error: error.message, durationMs: Date.now() - t0 });
    }
  }
  return results;
}

async function main() {
  const baseline = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  const wake = await waitForStagingApiReady({ apiOrigin: API, log: true });
  if (!wake.ready) {
    console.log(JSON.stringify({ ok: false, reason: 'api_not_ready', wake }, null, 2));
    process.exitCode = 1;
    return;
  }
  const secret = await resolveQaSecret();
  const invRes = await fetch(`${API}/api/qa/demo/inventory?datasetId=${encodeURIComponent(baseline.datasetId)}`, {
    headers: { 'x-qa-e2e-secret': secret },
    signal: AbortSignal.timeout(120_000),
  });
  const invBody = await invRes.json();
  if (!invRes.ok || !invBody?.data) {
    console.log(JSON.stringify({ ok: false, reason: 'inventory_fetch_failed', status: invRes.status, body: invBody }, null, 2));
    process.exitCode = 1;
    return;
  }
  const gaps = [];
  walkMinimums(baseline.minimums, invBody.data, '', gaps);
  const media = await probeMedia(baseline.mediaProbeSamples || []);
  const report = {
    ok: gaps.length === 0 && media.every(m => m.ok || m.status === 403 || m.status === 405),
    apiUrl: API,
    inventory: invBody.data,
    gaps,
    mediaProbes: media,
    baselineSchema: baseline.schemaVersion,
    generatedAt: new Date().toISOString(),
  };
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}

main().catch(err => { console.error(err.message); process.exitCode = 1; });