#!/usr/bin/env node
'use strict';
const { spawnSync } = require('node:child_process');
const path = require('path');

const repoRoot = path.join(__dirname, '..', '..');

function run(cmd, args, timeoutMs) {
  return spawnSync(cmd, args, { cwd: repoRoot, encoding: 'utf8', stdio: 'pipe', timeout: timeoutMs });
}

const wait = run('node', ['backend/scripts/wait-staging-api.js'], 4 * 60_000);
if (wait.status !== 0) {
  console.log(JSON.stringify({ ok: false, step: 'wait-staging-api' }));
  process.exit(1);
}

// Onboarding hosted E2E first while the API is warm from wait-staging-api; long scheduler
// and participation specs afterward were flaking the final onboarding_gate when run last.
const checks = [
  ['onboarding_gate', () => run('npm', ['run', 'staging:onboarding:verify'], 28 * 60_000)],
  ['runtime_restart', () => run('node', ['backend/scripts/verify-staging-runtime-restart.js'], 3 * 60_000)],
  ['outrider_scheduler_feed', () => run('node', ['backend/scripts/verify-staging-outrider-scheduler-sustained.js'], 4 * 60_000)],
  ['first_participation_e2e', () => run('npm', ['run', 'test:e2e:hosted-staging', '--', 'e2e/hosted-staging-first-participation.spec.ts', '--retries=1'], 12 * 60_000)],
];

const results = {};
let ok = true;
for (const [name, fn] of checks) {
  const r = fn();
  const pass = r.status === 0;
  results[name] = { ok: pass, exit: r.status };
  if (!pass) ok = false;
}

console.log(JSON.stringify({ ok, results, screenshots: 'docs/screenshots/rewards-first-signal-*.png' }, null, 2));
process.exitCode = ok ? 0 : 1;