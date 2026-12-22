#!/usr/bin/env node
/** Poll GitHub Actions for a commit SHA; emit monitor tokens to stdout only. */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { selectGitHubWorkflowRuns, evaluateGitHubRuns } from './deployment-state.mjs';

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

async function githubJson(url) {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) throw new Error(`github_http_${res.status}`);
  return res.json();
}

async function fetchRuns() {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const url = `https://api.github.com/repos/${owner}/${repo}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=100&page=${page}`;
    const body = await githubJson(url);
    all.push(...(body.workflow_runs || []));
    if ((body.workflow_runs || []).length < 100) break;
  }
  return selectGitHubWorkflowRuns(all, shaPrefix, branch);
}

async function fetchAttempt(runId, attempt) {
  const base = `https://api.github.com/repos/${owner}/${repo}/actions/runs/${runId}/attempts/${attempt}`;
  const [run, jobsBody] = await Promise.all([
    githubJson(base),
    githubJson(`${base}/jobs?per_page=100`),
  ]);
  return { run, jobs: jobsBody.jobs || [] };
}

while (Date.now() < deadline) {
  try {
    const runs = await fetchRuns();
    if (!runs.length) {
      await debug('waiting_for_run');
    } else {
      const runRecords = [];
      for (const selectedRun of runs) {
        const attempts = Math.max(1, Number(selectedRun.run_attempt || 1));
        const records = [];
        for (let attempt = 1; attempt <= attempts; attempt++) {
          const { run, jobs } = await fetchAttempt(selectedRun.id, attempt);
          const failedJobs = jobs.filter(j => ['failure', 'cancelled', 'timed_out'].includes(j.conclusion));
          records.push({ attempt, status: run.status, conclusion: run.conclusion, failedJobs: failedJobs.length });
        }
        runRecords.push({ run: selectedRun, attempts: records });
      }
      const summary = evaluateGitHubRuns(runRecords);
      const states = summary.history.map(h => `${h.workflow}:run${h.runNumber}:attempts=${h.attempts.map(a => `${a.number}-${a.status}-${a.conclusion}`).join('|')}`);
      await debug(`workflow_states=${states.join(';')}`);
      if (summary.state === 'success') {
        console.log(`DONE: ci ${shaPrefix} workflows=${states.join(';')}`);
        process.exit(0);
      }
      if (summary.state === 'failed') {
        console.log(`FAILED: ci ${shaPrefix} workflows=${states.join(';')}`);
        process.exit(1);
      }
    }
  } catch (err) {
    await debug(`error ${err.message}`);
  }
  await new Promise(r => setTimeout(r, pollMs));
}
console.log(`FAILED: ci ${shaPrefix} timed_out after ${maxHours}h log=${logPath}`);
process.exit(1);
