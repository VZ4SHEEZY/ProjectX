#!/usr/bin/env node
/**
 * Isolated Playwright runner: durable logs, install verification, honest exit codes.
 * Do not pipe this script through tail — stdout/stderr are tee'd to logs/e2e-isolated-*.log.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const logsDir = path.join(root, 'logs');
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const logPath = path.join(logsDir, `e2e-isolated-${stamp}.log`);
const latestPath = path.join(logsDir, 'e2e-isolated-latest.log');
const lockPath = path.join(root, '.playwright-e2e.lock');

fs.mkdirSync(logsDir, { recursive: true });

function acquireLock() {
  if (fs.existsSync(lockPath)) {
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs;
    if (ageMs < 2 * 60 * 60_000) {
      console.error(`[run-isolated-e2e] Refusing to start: lock ${lockPath} (${Math.round(ageMs / 1000)}s old)`);
      process.exit(2);
    }
  }
  fs.writeFileSync(lockPath, `${process.pid} ${new Date().toISOString()}\n`);
}

function releaseLock() {
  try {
    fs.unlinkSync(lockPath);
  } catch {
    /* ignore */
  }
}

function runVerify() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'scripts', 'verify-playwright-install.mjs')], {
      cwd: root,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`verify exit ${code}`))));
  });
}

async function main() {
  acquireLock();
  process.on('exit', releaseLock);
  process.on('SIGINT', () => {
    releaseLock();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    releaseLock();
    process.exit(143);
  });

  await runVerify();

  const logStream = fs.createWriteStream(logPath, { flags: 'a' });
  logStream.write(`# isolated e2e ${new Date().toISOString()}\n# args: ${process.argv.slice(2).join(' ')}\n\n`);
  fs.writeFileSync(latestPath, `${logPath}\n`);

  const playwrightBin = path.join(root, 'node_modules', '.bin', 'playwright');
  const args = ['test', ...process.argv.slice(2)];
  const child = spawn(playwrightBin, args, {
    cwd: root,
    env: { ...process.env, CI: process.env.CI || 'true' },
    stdio: ['inherit', 'pipe', 'pipe'],
  });

  const tee = (chunk, isErr) => {
    logStream.write(chunk);
    (isErr ? process.stderr : process.stdout).write(chunk);
  };
  child.stdout.on('data', (c) => tee(c, false));
  child.stderr.on('data', (c) => tee(c, true));

  const result = await new Promise((resolve) => {
    child.on('error', (error) => resolve({ code: null, signal: null, error }));
    child.on('exit', (code, signal) => resolve({ code, signal, error: null }));
  });

  logStream.write(`\n# exit code=${result.code} signal=${result.signal || ''}\n`);
  logStream.end();
  releaseLock();

  if (result.error) {
    console.error(`[run-isolated-e2e] Failed to start Playwright: ${result.error.message}`);
    process.exit(1);
  }
  if (result.signal) {
    console.error(`[run-isolated-e2e] Playwright terminated by ${result.signal}`);
    process.exit(1);
  }
  const code = result.code ?? 1;
  console.error(`[run-isolated-e2e] Complete. log=${logPath} exit=${code}`);
  process.exit(code);
}

main().catch((error) => {
  releaseLock();
  console.error(`[run-isolated-e2e] ${error.message}`);
  process.exit(1);
});