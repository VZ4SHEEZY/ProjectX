#!/usr/bin/env node
'use strict';
const { execFileSync } = require('node:child_process');

const FE = process.env.HOSTED_STAGING_URL || 'https://cyberdope-staging.vercel.app';
const API = process.env.STAGING_API_URL || 'https://cyberdope-api-staging.onrender.com';
const local = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();

async function hostedFeIncludesCivilizationUi() {
  const html = await fetch(`${FE}/`).then(r => r.text());
  const assetMatch = html.match(/\/assets\/index\.[A-Za-z0-9_-]+\.js/);
  if (!assetMatch) return false;
  const js = await fetch(`${FE}${assetMatch[0]}`).then(r => r.text());
  return js.includes('civilization/standings') || js.includes('faction-civilization-standings');
}

async function main() {
  const [fe, api, season, feFeatureOk] = await Promise.all([
    fetch(`${FE}/build-meta.json`).then(r => r.json()),
    fetch(`${API}/api/health`).then(r => r.json()),
    fetch(`${API}/api/factions/civilization/season`).then(r => r.json()),
    hostedFeIncludesCivilizationUi(),
  ]);
  const apiFeatureOk =
    season?.success === true &&
    season?.data?.season?.combatEnabled === false &&
    season?.data?.rulesVersion === '5b-preview-1' &&
    Array.isArray(season?.data?.calendar);
  const standings = await fetch(`${API}/api/factions/civilization/standings`).then(r => r.json());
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