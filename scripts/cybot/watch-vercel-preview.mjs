#!/usr/bin/env node
/**
 * Poll Vercel git-linked preview deployments (project-x) for a commit SHA.
 * Emits DONE/FAILED tokens to stdout for monitors. Does not inspect manual
 * cyberdope-staging production-target promotes.
 */
import { readFile } from 'node:fs/promises';
import { selectVercelDeployments, classifyVercelDeployment } from './deployment-state.mjs';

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
  return selectVercelDeployments(body.deployments || [], shaPrefix, branch);
}

while (Date.now() < deadline) {
  try {
    const matches = await latestForBranch();
    const latest = matches[0] || null;
    const state = classifyVercelDeployment(latest);
    const attempts = matches.map(d => `${d.uid}:${d.readyState}`).join('|') || 'none';
    if (state === 'ready') {
      console.log(`DONE: vercel_preview ${shaPrefix} branch=${branch} latest=${latest.uid}:READY attempts=${attempts}`);
      process.exit(0);
    }
    if (state === 'failed') {
      console.log(`FAILED: vercel_preview ${shaPrefix} branch=${branch} latest=${latest.uid}:${latest.readyState} attempts=${attempts}`);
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
