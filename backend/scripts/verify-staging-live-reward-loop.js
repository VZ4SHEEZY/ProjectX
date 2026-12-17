#!/usr/bin/env node
'use strict';
/**
 * Permanent gate: staging live progression env + full earn→equip journey (no demo checkpoints).
 */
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

const progressionEnv = run('node', ['backend/scripts/verify-staging-progression-worker.js'], 3 * 60_000);
const progressionEnvOk = progressionEnv.status === 0
  && progressionEnv.stdout.includes('"ok": true');

const restartPersistence = run('node', ['backend/scripts/verify-staging-reward-restart-persistence.js'], 5 * 60_000);

const e2e = run(
  'npm',
  ['run', 'test:e2e:hosted-staging', '--', 'e2e/hosted-staging-live-reward-loop.spec.ts', '--project=desktop-hosted', '--retries=1'],
  14 * 60_000,
);

const restartOk = restartPersistence.status === 0;
const ok = progressionEnvOk && restartOk && e2e.status === 0;
console.log(JSON.stringify({
  ok,
  progressionEnv: { ok: progressionEnvOk, exit: progressionEnv.status },
  restartPersistence: { ok: restartOk, exit: restartPersistence.status },
  liveRewardE2e: { ok: e2e.status === 0, exit: e2e.status },
  screenshots: 'docs/screenshots/live-reward-loop/*.png',
}, null, 2));
if (!ok && e2e.stderr) process.stderr.write(e2e.stderr.slice(-2000));
process.exitCode = ok ? 0 : 1;