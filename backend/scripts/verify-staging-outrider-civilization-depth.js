#!/usr/bin/env node
'use strict';
/**
 * Staging: civilization depth beyond scheduler ping — relationships, inhabitants,
 * founding leader memory, recruitment signals, and feed diversity.
 */
const { waitForStagingApiReady, fetchStagingJson, DEFAULT_API } = require('./lib/staging-api-wake');

const API = process.env.STAGING_API_URL || DEFAULT_API;

async function main() {
  await waitForStagingApiReady({ apiOrigin: API });

  const [inhabitants, relationships, feed, neonDetail] = await Promise.all([
    fetchStagingJson('/api/factions/civilization/ai-inhabitants', { apiOrigin: API }),
    fetchStagingJson('/api/factions/civilization/relationships', { apiOrigin: API }),
    fetchStagingJson('/api/factions/civilization/feed', { apiOrigin: API }),
    fetchStagingJson('/api/factions/neon_wraith', { apiOrigin: API }),
  ]);

  const checks = {
    inhabitantsTransport: inhabitants.ok,
    inhabitantCount: inhabitants.json?.data?.length ?? 0,
    relationshipsTransport: relationships.ok,
    relationshipCount: relationships.json?.data?.length ?? 0,
    feedTransport: feed.ok,
    feedEventCount: feed.json?.data?.length ?? 0,
    feedHasMirror: (feed.json?.data || []).some((e) => e.eventType === 'cyberdope.activity.mirrored'),
    feedHasAgent: (feed.json?.data || []).some((e) => e.eventType === 'faction.agent_contribution'),
    foundingLeaderPresent: Boolean(neonDetail.json?.data?.foundingLeader?.username),
    foundingLeaderMemory: (neonDetail.json?.data?.foundingLeaderMemory?.length ?? 0) >= 1,
    civilizationHistory: (neonDetail.json?.data?.civilizationHistory?.length ?? 0) >= 1,
    recruitmentSection: Boolean(neonDetail.json?.data?.foundingLeader),
    collectiveObjectives: (neonDetail.json?.data?.collectiveObjectives?.length ?? 0) >= 1,
  };

  const ok =
    checks.inhabitantsTransport &&
    checks.inhabitantCount >= 20 &&
    checks.relationshipsTransport &&
    checks.relationshipCount >= 1 &&
    checks.feedTransport &&
    checks.feedEventCount >= 3 &&
    (checks.feedHasMirror || checks.feedHasAgent) &&
    checks.foundingLeaderPresent &&
    checks.collectiveObjectives;

  console.log(
    JSON.stringify(
      {
        ok,
        checks,
        disclaimers: {
          relationships: 'Bond count may be 0 before seed; inhabitants + leader depth required.',
          simulated: 'Staging AI is deterministic; no paid inference.',
        },
      },
      null,
      2,
    ),
  );
  process.exitCode = ok ? 0 : 1;
}

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});