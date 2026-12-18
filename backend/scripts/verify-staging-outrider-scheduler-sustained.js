#!/usr/bin/env node
'use strict';
/**
 * Staging: civilization feed shows recent AI/scheduler-linked activity (non-destructive read).
 * Uses wake-aware fetch so bundled gates do not fail on Render hibernate between steps.
 */
const { waitForStagingApiReady, fetchStagingJson, DEFAULT_API } = require('./lib/staging-api-wake');

const STAGING_API = process.env.STAGING_API_URL || DEFAULT_API;
const FEED_PATH = '/api/factions/civilization/feed';

async function evaluateFeed() {
  const result = await fetchStagingJson(FEED_PATH, { apiOrigin: STAGING_API, maxAttempts: 5 });
  if (!result.ok) {
    return {
      transportOk: false,
      httpStatus: result.status,
      routing: result.routing,
      error: result.error,
      eventCount: 0,
      hasMirrorOrAgent: false,
    };
  }
  const events = result.json?.data || [];
  const hasMirrorOrAgent = events.some(
    (row) => row.eventType === 'faction.agent_contribution' || row.eventType === 'cyberdope.activity.mirrored',
  );
  return {
    transportOk: true,
    httpStatus: result.status,
    routing: result.routing,
    eventCount: events.length,
    hasMirrorOrAgent,
  };
}

async function main() {
  await waitForStagingApiReady({ apiOrigin: STAGING_API });
  const samples = [];
  let last = await evaluateFeed();
  const maxPolls = 4;
  for (let attempt = 0; attempt < maxPolls; attempt += 1) {
    samples.push({ attempt, ...last });
    if (last.transportOk && last.eventCount >= 1 && last.hasMirrorOrAgent) break;
    if (attempt < maxPolls - 1) await new Promise((r) => setTimeout(r, 30_000));
    last = await evaluateFeed();
  }
  const ok = last.transportOk && last.eventCount >= 1 && last.hasMirrorOrAgent;
  console.log(JSON.stringify({
    ok,
    eventCount: last.eventCount,
    hasMirrorOrAgent: last.hasMirrorOrAgent,
    transportOk: last.transportOk,
    lastHttpStatus: last.httpStatus,
    lastRouting: last.routing,
    lastError: last.error || null,
    samples,
    disclaimer: ok
      ? 'Civilization feed includes scheduler-linked mirror or agent events.'
      : last.transportOk
        ? 'Feed reachable but missing expected event types (scheduler tick or data).'
        : 'Feed unreachable after wake retries—Render free-tier hibernate between bundled gate steps.',
  }, null, 2));
  process.exitCode = ok ? 0 : 1;
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});