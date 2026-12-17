#!/usr/bin/env node
'use strict';
/**
 * Staging: earned progression + equipped cosmetic survive API wake / health stability (read-only restart proxy).
 */
const { waitForStagingApiReady } = require('./lib/staging-api-wake');

const STAGING_API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';

async function healthRevision() {
  const res = await fetch(`${STAGING_API}/api/health`, { signal: AbortSignal.timeout(120_000) });
  const body = await res.json();
  return body.revision;
}

async function sleep(ms) {
  await new Promise(r => setTimeout(r, ms));
}

async function waitForSignalMark(auth, userId, maxMs = 180_000) {
  const deadline = Date.now() + maxMs;
  while (Date.now() < deadline) {
    const prog = await fetch(`${STAGING_API}/api/progression/users/${userId}`, { headers: auth }).then(r => r.json());
    const d = prog.data || {};
    if (
      d.projectionState === 'available'
      && d.unlocks?.unlocked?.some(u => u.id === 'signal_mark')
      && !d.dataSource
    ) {
      return d;
    }
    await sleep(5_000);
  }
  throw new Error('signal_mark_unlock_timeout');
}

async function main() {
  await waitForStagingApiReady({ baseUrl: STAGING_API });
  const runId = `rr${Date.now().toString(36).slice(-7)}`;
  const reg = await fetch(`${STAGING_API}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: runId,
      email: `${runId}@example.invalid`,
      password: `Qa_${runId}_9x`,
      dateOfBirth: '2000-03-15',
    }),
  });
  if (!reg.ok) {
    console.log(JSON.stringify({ ok: false, step: 'register', status: reg.status }));
    process.exit(1);
  }
  const { token, user } = await reg.json();
  const userId = String(user._id || user.id);
  const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const post = await fetch(`${STAGING_API}/api/posts`, {
    method: 'POST',
    headers: auth,
    body: JSON.stringify({ content: `Restart persistence ${runId}`, type: 'text' }),
  });
  if (post.status !== 201) {
    console.log(JSON.stringify({ ok: false, step: 'post', status: post.status }));
    process.exit(1);
  }

  await waitForSignalMark(auth, userId);

  const equip = await fetch(`${STAGING_API}/api/profiles/me`, {
    method: 'PUT',
    headers: auth,
    body: JSON.stringify({ layout: { progressionCosmetics: { activeBadgeId: 'signal_mark' } } }),
  });
  const layoutBefore = await fetch(`${STAGING_API}/api/profiles/me`, { headers: auth }).then(r => r.json());
  const badgeBefore = layoutBefore.data?.layout?.progressionCosmetics?.activeBadgeId;

  const revBefore = await healthRevision();
  await sleep(8_000);
  await waitForStagingApiReady({ baseUrl: STAGING_API, attempts: 3, delayMs: 10_000 });
  const revAfter = await healthRevision();

  const progAfter = await fetch(`${STAGING_API}/api/progression/users/${userId}`, { headers: auth }).then(r => r.json());
  const layoutAfter = await fetch(`${STAGING_API}/api/profiles/me`, { headers: auth }).then(r => r.json());
  const badgeAfter = layoutAfter.data?.layout?.progressionCosmetics?.activeBadgeId;

  const ok =
    badgeBefore === 'signal_mark'
    && badgeAfter === 'signal_mark'
    && progAfter.data?.unlocks?.unlocked?.some(u => u.id === 'signal_mark')
    && !progAfter.data?.dataSource;

  console.log(JSON.stringify({
    ok,
    userId,
    faction: user.faction,
    badgeBefore,
    badgeAfter,
    revisionBefore: revBefore,
    revisionAfter: revAfter,
    equipStatus: equip.status,
  }, null, 2));
  process.exitCode = ok ? 0 : 1;
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});