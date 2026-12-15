#!/usr/bin/env node
/**
 * Poll Vercel git-linked preview deployments (project-x) for a commit SHA.
 * Emits DONE/FAILED tokens to stdout for monitors. Does not inspect manual
 * cyberdope-staging production-target promotes.
 */
import { readFile } from 'node:fs/promises';

const [shaPrefix, branch = 'discover-direct'] = process.argv.slice(2);
if (!shaPrefix) {
  console.error('Usage: watch-vercel-preview.mjs <commit-sha-prefix> [git-branch]');
  process.exit(2);
}

const PROJECT_ID = process.env.VERCEL_PREVIEW_PROJECT_ID || 'prj_wNhHmHSoBbrKbrgkJ5BDX0V5vtWi';
const tokenPath = `${process.env.HOME}/.local/share/cybot/secrets/vercel-api-token`;
const pollMs = Number(process.env.CYBOT_VERCEL_POLL_MS || '30000');
const maxHours = Number(process.env.CYBOT_VERCEL_MAX_HOURS || '2');
const deadline = Date.now() + maxHours * 3600_000;

const token = (await readFile(tokenPath, 'utf8')).trim();

async function latestForBranch() {
  const url = `https://api.vercel.com/v6/deployments?projectId=${PROJECT_ID}&limit=30`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`vercel_http_${res.status}`);
  const body = await res.json();
  return (body.deployments || []).filter(
    d => String(d.meta?.githubCommitSha || '').startsWith(shaPrefix)
      && (d.meta?.githubCommitRef === branch || !d.meta?.githubCommitRef),
  );
}

while (Date.now() < deadline) {
  try {
    const matches = await latestForBranch();
    const ready = matches.find(d => d.readyState === 'READY');
    const err = matches.find(d => d.readyState === 'ERROR' || d.readyState === 'CANCELED');
    if (ready) {
      console.log(`DONE: vercel_preview ${shaPrefix} branch=${branch} url=https://${ready.url}`);
      process.exit(0);
    }
    if (err && !matches.some(d => d.readyState === 'BUILDING' || d.readyState === 'QUEUED')) {
      console.log(`FAILED: vercel_preview ${shaPrefix} branch=${branch} error=${err.errorMessage || err.readyState}`);
      process.exit(1);
    }
  } catch (e) {
    await new Promise(r => setTimeout(r, pollMs));
    continue;
  }
  await new Promise(r => setTimeout(r, pollMs));
}
console.log(`FAILED: vercel_preview ${shaPrefix} timed_out`);
process.exit(1);