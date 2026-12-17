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

async function main() {
  await waitForStagingApiReady({ baseUrl: STAGING_API });
  const samples = [];
  for (let i = 0; i < 3; i += 1) {
    const body = await fetchFeed();
    samples.push((body.data || []).length);
    if (i < 2) await new Promise(r => setTimeout(r, 15_000));
  }
  const last = await fetchFeed();
  const events = last.data || [];
  const hasMirrorOrAgent = events.some(
    row => row.eventType === 'faction.agent_contribution' || row.eventType === 'cyberdope.activity.mirrored',
  );
  const ok = events.length >= 1 && hasMirrorOrAgent;
  console.log(JSON.stringify({
    ok,
    eventCount: events.length,
    sampleCounts: samples,
    hasMirrorOrAgent,
    disclaimer: 'Read-only check; scheduler may be between ticks on free-tier API.',
  }, null, 2));
  process.exitCode = ok ? 0 : 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});