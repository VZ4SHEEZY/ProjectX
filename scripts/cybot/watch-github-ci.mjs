#!/usr/bin/env node
/** Poll GitHub Actions for a commit SHA; emit monitor tokens to stdout only. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const [shaPrefix, branch = 'discover-direct'] = process.argv.slice(2);
if (!shaPrefix) {
  console.error('Usage: watch-github-ci.mjs <commit-sha-prefix> [branch]');
  process.exit(2);
}

const tokenPath = process.env.GITHUB_TOKEN_PATH
  || `${process.env.HOME}/.local/share/cybot/secrets/github/projectx.token`;
const pollMs = Number(process.env.CYBOT_CI_POLL_MS || '30000');
const maxHours = Number(process.env.CYBOT_CI_MAX_HOURS || '2');
const logPath = process.env.CYBOT_CI_WATCH_LOG
  || `${process.env.HOME}/.grok/long-running-background-tasks/watch_ci_${shaPrefix}.log`;

const debug = async (line) => {
  const fs = await import('node:fs/promises');
  await fs.mkdir(path.dirname(logPath), { recursive: true });
  await fs.appendFile(logPath, `${line}\n`);
};

const token = (await readFile(tokenPath, 'utf8')).trim();
const owner = 'VZ4SHEEZY';
const repo = 'ProjectX';
const deadline = Date.now() + maxHours * 3600_000;

async function fetchRun() {
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=20`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`github_http_${res.status}`);
  const body = await res.json();
  return (body.workflow_runs || []).find(r => String(r.head_sha || '').startsWith(shaPrefix));
}

async function fetchJobs(runId) {
  const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/jobs?per_page=20`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`github_jobs_${res.status}`);
  const body = await res.json();
  return body.jobs || [];
}

while (Date.now() < deadline) {
  try {
    const run = await fetchRun();
    if (!run) {
      await debug('waiting_for_run');
    } else {
      const jobs = await fetchJobs(run.id);
      const summary = jobs.map(j => `${j.name}:${j.status}/${j.conclusion || '-'}`).join(',');
      await debug(`run=${run.id} status=${run.status} conclusion=${run.conclusion} jobs=${summary}`);
      if (run.status === 'completed') {
        const failed = jobs.filter(j => j.conclusion === 'failure' || j.conclusion === 'cancelled');
        if (run.conclusion === 'success' && failed.length === 0) {
          console.log(`DONE: ci ${shaPrefix} run=${run.id} url=${run.html_url}`);
          process.exit(0);
        }
        console.log(`FAILED: ci ${shaPrefix} run=${run.id} conclusion=${run.conclusion} failed_jobs=${failed.map(j => j.name).join('|')} url=${run.html_url}`);
        process.exit(1);
      }
      if (run.status === 'in_progress' || run.status === 'queued') {
        // heartbeat for operators (optional wakeup)
        const e2e = jobs.find(j => /playwright|e2e/i.test(j.name));
        if (e2e?.status === 'in_progress') {
          console.log(`ACTION_REQUIRED: ci ${shaPrefix} e2e_in_progress run=${run.id}`);
        }
      }
    }
  } catch (err) {
    await debug(`error ${err.message}`);
  }
  await new Promise(r => setTimeout(r, pollMs));
}
console.log(`FAILED: ci ${shaPrefix} timed_out after ${maxHours}h log=${logPath}`);
process.exit(1);