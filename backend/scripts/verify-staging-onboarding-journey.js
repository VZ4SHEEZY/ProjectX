#!/usr/bin/env node
'use strict';
/**
 * Permanent hosted staging gate: full new-user onboarding journey (zodiac + independent policy).
 * Requires operator staging creds only for unrelated suites; this spec uses disposable accounts.
 */
const { spawnSync } = require('node:child_process');
const path = require('path');

const repoRoot = path.join(__dirname, '..', '..');

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: 'pipe',
    ...opts,
  });
}

const wait = run('node', ['backend/scripts/wait-staging-api.js'], { timeout: 4 * 60_000 });
if (wait.status !== 0) {
  console.log(JSON.stringify({ ok: false, step: 'wait-staging-api', detail: wait.stderr || wait.stdout }));
  process.exitCode = 1;
  process.exit();
}

const parity = run('node', ['backend/scripts/verify-staging-revision-parity.js'], { timeout: 5 * 60_000 });
const parityOk = parity.status === 0 && parity.stdout.includes('"ok": true');

const e2e = run(
  'npm',
  [
    'run',
    'test:e2e:hosted-staging',
    '--',
    'e2e/hosted-staging-onboarding-complete-journey.spec.ts',
    '--retries=1',
  ],
  { timeout: 25 * 60_000, shell: false },
);

const ok = parityOk && e2e.status === 0;
console.log(
  JSON.stringify(
    {
      ok,
      stagingParityOk: parityOk,
      hostedOnboardingExit: e2e.status,
      screenshots: 'docs/screenshots/onboarding-journey/',
    },
    null,
    2,
  ),
);
process.exitCode = ok ? 0 : 1;