#!/usr/bin/env node
'use strict';
const { execFileSync } = require('node:child_process');
const { waitForStagingApiReady, fetchStagingJson } = require('./lib/staging-api-wake');

const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const local = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

async function fetchFeJson(url) {
  let last = '';
  for (let i = 0; i < 4; i += 1) {
    const res = await fetch(url);
    last = await res.text();
    try {
      return JSON.parse(last);
    } catch {
      if (i < 3) await new Promise(r => setTimeout(r, 4000 * (i + 1)));
    }
  }
  throw new Error(`Non-JSON from ${url}: ${last.slice(0, 120)}`);
}

async function hostedFeIncludesCivilizationUi() {
  const html = await fetch(`${FE}/`).then(r => r.text());
  const assetMatch = html.match(/\/assets\/index\.[A-Za-z0-9_-]+\.js/);
  if (!assetMatch) return false;
  const js = await fetch(`${FE}${assetMatch[0]}`).then(r => r.text());
  return js.includes('civilization/season')
    || js.includes('faction-war-season-calendar')
    || js.includes('faction-civilization-standings');
}

async function main() {
  const wake = await waitForStagingApiReady({
    apiOrigin: API,
    maxAttempts: Number(process.env.STAGING_WAKE_ATTEMPTS || 18),
    intervalMs: 10_000,
    log: false,
  });
  if (!wake.ready) {
    console.log(JSON.stringify({ ok: false, error: 'staging_api_not_ready', apiUrl: API }, null, 2));
    process.exitCode = 1;
    return;
  }
  const feFeatureOk = await hostedFeIncludesCivilizationUi();
  const fe = await fetchFeJson(`${FE}/build-meta.json`);
  const healthRes = await fetchStagingJson('/api/health', { apiOrigin: API });
  const seasonRes = await fetchStagingJson('/api/factions/civilization/season', { apiOrigin: API });
  const standingsRes = await fetchStagingJson('/api/factions/civilization/standings', { apiOrigin: API });
  if (!healthRes.ok || !seasonRes.ok || !standingsRes.ok) {
    console.log(JSON.stringify({
      ok: false,
      error: 'staging_fetch_failed',
      health: healthRes,
      season: seasonRes,
      standings: standingsRes,
    }, null, 2));
    process.exitCode = 1;
    return;
  }
  const api = healthRes.json;
  const season = seasonRes.json;
  const standings = standingsRes.json;
  const apiFeatureOk =
    season?.success === true &&
    season?.data?.season?.combatEnabled === false &&
    season?.data?.rulesVersion === '5b-preview-1' &&
    Array.isArray(season?.data?.calendar);
  const apiStandingsOk = standings?.success === true && Array.isArray(standings?.data?.standings);
  const feRev = String(fe.revision || '');
  const apiRev = String(api.revision || '');
  const feMatchesGitHead = feRev.startsWith(local.slice(0, 7));
  const ok =
    apiFeatureOk &&
    apiStandingsOk &&
    feFeatureOk &&
    feRev.length >= 7 &&
    apiRev.length >= 7;
  console.log(JSON.stringify({
    ok,
    local,
    fe: fe.revision,
    api: api.revision,
    apiFeatureOk,
    apiStandingsOk,
    feFeatureOk,
    feMatchesGitHead,
    feUrl: FE,
    apiUrl: API,
  }, null, 2));
  if (!ok) process.exitCode = 1;
}

main().catch(e => { console.error(e.message); process.exitCode = 1; });