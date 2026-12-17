#!/usr/bin/env node
'use strict';
/**
 * Staging: civilization feed shows recent AI/scheduler-linked activity (non-destructive read).
 */
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

const STAGING_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function fetchFeed() {
  const res = await fetch(`${STAGING_API}/api/factions/civilization/feed`, { signal: AbortSignal.timeout(120_000) });
  if (!res.ok) throw new Error(`civilization_feed_${res.status}`);
  return res.json();
}

async function evaluateFeed() {
  const body = await fetchFeed();
  const events = body.data || [];
  const hasMirrorOrAgent = events.some(
    row => row.eventType === 'faction.agent_contribution' || row.eventType === 'cyberdope.activity.mirrored',
  );
  return { eventCount: events.length, hasMirrorOrAgent };
}

async function main() {
  await waitForStagingApiReady({ baseUrl: STAGING_API });
  const samples = [];
  let last = { eventCount: 0, hasMirrorOrAgent: false };
  const maxAttempts = 5;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    last = await evaluateFeed();
    samples.push(last.eventCount);
    if (last.eventCount >= 1 && last.hasMirrorOrAgent) break;
    if (attempt < maxAttempts - 1) await new Promise(r => setTimeout(r, 45_000));
  }
  for (let i = 0; i < 2; i += 1) {
    await new Promise(r => setTimeout(r, 15_000));
    const snap = await evaluateFeed();
    samples.push(snap.eventCount);
  }
  const ok = last.eventCount >= 1 && last.hasMirrorOrAgent;
  console.log(JSON.stringify({
    ok,
    eventCount: last.eventCount,
    sampleCounts: samples,
    hasMirrorOrAgent: last.hasMirrorOrAgent,
    disclaimer: 'Read-only check; scheduler may be between ticks on free-tier API.',
  }, null, 2));
  process.exitCode = ok ? 0 : 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});