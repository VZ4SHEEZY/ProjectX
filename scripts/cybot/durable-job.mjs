#!/usr/bin/env node
/**
 * Durable job runner for OpenClaw → Cursor long tasks.
 * Survives conversational turn / Await watcher interruptions; agents resume via checkpoint + logs.
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile, appendFile, unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const STATE_DIR = process.env.CYBOT_JOB_STATE_DIR
  || path.join(process.env.HOME || '/tmp', '.local/state/cybot/jobs');
const jobId = process.argv[2];
const command = process.argv.slice(3).join(' ').trim();

if (!jobId || !command) {
  console.error('Usage: durable-job.mjs <job-id> <shell command>');
  process.exit(2);
}

const safeId = jobId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
const dir = path.join(STATE_DIR, safeId);
const logPath = path.join(dir, 'run.log');
const checkpointPath = path.join(dir, 'checkpoint.json');
const lockPath = path.join(dir, 'lock.pid');
const metaPath = path.join(dir, 'meta.json');
const MAX_RECOVERY_ATTEMPTS = Number(process.env.CYBOT_JOB_MAX_RECOVERIES || '3');

async function writeCheckpoint(patch) {
  const prev = existsSync(checkpointPath)
    ? JSON.parse(await readFile(checkpointPath, 'utf8'))
    : { jobId: safeId, attempts: 0, phase: 'init', updatedAt: null };
  const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
  await writeFile(checkpointPath, `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

async function acquireLock() {
  await mkdir(dir, { recursive: true });
  if (existsSync(lockPath)) {
    const oldPid = Number(await readFile(lockPath, 'utf8'));
    if (oldPid && !Number.isNaN(oldPid)) {
      try {
        process.kill(oldPid, 0);
        throw new Error(`DUPLICATE_JOB: ${safeId} already running (pid ${oldPid})`);
      } catch (err) {
        if (err.message?.startsWith('DUPLICATE_JOB')) throw err;
      }
    }
  }
  await writeFile(lockPath, String(process.pid));
}

async function releaseLock() {
  try { await unlink(lockPath); } catch { /* ignore */ }
}

function heartbeat(line) {
  const msg = `[${new Date().toISOString()}] ${line}\n`;
  return appendFile(logPath, msg);
}

async function main() {
  await acquireLock();
  const cp = await writeCheckpoint({ phase: 'starting', command });
  await writeFile(metaPath, `${JSON.stringify({
    jobId: safeId,
    command,
    startedAt: new Date().toISOString(),
    pid: process.pid,
    logPath,
    checkpointPath,
  }, null, 2)}\n`);
  await heartbeat(`JOB_START pid=${process.pid} cmd=${command}`);

  const child = spawn(command, {
    shell: true,
    cwd: process.env.CYBOT_JOB_CWD || process.cwd(),
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  await writeCheckpoint({ phase: 'running', childPid: child.pid });

  child.stdout.on('data', chunk => appendFile(logPath, chunk));
  child.stderr.on('data', chunk => appendFile(logPath, chunk));

  const exit = await new Promise(resolve => {
    child.on('close', (code, signal) => resolve({ code: code ?? 1, signal }));
  });

  const success = exit.code === 0;
  const attempts = (cp.attempts || 0) + (success ? 0 : 1);
  await writeCheckpoint({
    phase: success ? 'completed' : 'failed',
    exitCode: exit.code,
    signal: exit.signal || null,
    attempts,
    finishedAt: new Date().toISOString(),
  });
  await heartbeat(`JOB_END exit=${exit.code} signal=${exit.signal || ''} success=${success}`);
  await releaseLock();

  // stdout tokens for monitors (debug goes to log only)
  if (success) {
    console.log(`DONE: ${safeId} exit=0 log=${logPath}`);
    process.exit(0);
  }
  if (attempts >= MAX_RECOVERY_ATTEMPTS) {
    console.log(`FAILED: ${safeId} exit=${exit.code} attempts=${attempts} log=${logPath}`);
    process.exit(exit.code || 1);
  }
  console.log(`ACTION_REQUIRED: ${safeId} exit=${exit.code} attempts=${attempts} log=${logPath}`);
  process.exit(exit.code || 1);
}

main().catch(async err => {
  await heartbeat(`JOB_ERROR ${err.message}`);
  await writeCheckpoint({ phase: 'error', error: err.message });
  await releaseLock();
  console.log(`FAILED: ${safeId} error=${err.message}`);
  process.exit(1);
});