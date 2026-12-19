#!/usr/bin/env node
'use strict';
/**
 * Build + promote cyberdope-staging.vercel.app (manual — project autoDeploy is off).
 * Requires ~/.local/share/cybot/secrets/vercel-api-token
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '../..');
const TOKEN = fs.readFileSync(path.join(process.env.HOME, '.local/share/cybot/secrets/vercel-api-token'), 'utf8').trim();
const ORG = 'team_u4K0VZUDUu7Jmh8zcXhjzlkZ';
const PROJECT = 'prj_6s4z9fj011dy1Aw6SsSgvFR3FouP';

const env = {
  ...process.env,
  VERCEL_ORG_ID: ORG,
  VERCEL_PROJECT_ID: PROJECT,
  VERCEL_TOKEN: TOKEN,
  VITE_DEPLOYMENT_ENV: 'staging',
  VITE_API_URL: 'https://cyberdope-api-staging.onrender.com/api',
  VITE_SOCKET_URL: 'https://cyberdope-api-staging.onrender.com',
  VITE_USER_FACING_PROGRESSION_ENABLED: 'true',
  VITE_PROGRESSION_ROLLOUT_STAGE: '4',
  VITE_OUTRIDER_ENABLED: 'true',
  VITE_DRIPS_MEMORIES_ENABLED: 'true',
  VERCEL_GIT_COMMIT_SHA: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
};

function run(cmd, args) {
  execFileSync(cmd, args, { cwd: ROOT, env, stdio: 'inherit' });
}

run('npx', ['--yes', 'vercel@latest', 'build', '--prod', '--token', TOKEN, '--yes']);
run('npx', ['--yes', 'vercel@latest', 'deploy', '--prebuilt', '--prod', '--token', TOKEN, '--yes']);
const revision = env.VERCEL_GIT_COMMIT_SHA;
console.log(JSON.stringify({ ok: true, revision, url: 'https://cyberdope-staging.vercel.app' }));