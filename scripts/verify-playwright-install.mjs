#!/usr/bin/env node
/**
 * Fail fast before Playwright starts if node_modules is mid-install or unreadable.
 * Fixes recurring ENOENT on playwright-core/index.js (permissions, concurrent npm ci).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function pkgDir(name) {
  return path.join(root, 'node_modules', name);
}

function assertReadable(filePath, label) {
  try {
    fs.accessSync(filePath, fs.constants.R_OK);
  } catch {
    throw new Error(`${label} is missing or not readable: ${filePath}`);
  }
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size < 8) {
    throw new Error(`${label} looks corrupt (${stat.size} bytes): ${filePath}`);
  }
}

async function main() {
  const coreRoot = pkgDir('playwright-core');
  const testRoot = pkgDir('@playwright/test');
  assertReadable(path.join(coreRoot, 'package.json'), 'playwright-core package.json');
  assertReadable(path.join(coreRoot, 'index.js'), 'playwright-core entry');
  assertReadable(path.join(testRoot, 'package.json'), '@playwright/test package.json');
  const bin = path.join(root, 'node_modules', '.bin', 'playwright');
  assertReadable(bin, 'playwright CLI shim');

  const lockPath = path.join(root, '.playwright-e2e-install.lock');
  if (fs.existsSync(lockPath)) {
    const ageMs = Date.now() - fs.statSync(lockPath).mtimeMs;
    if (ageMs < 15 * 60_000) {
      throw new Error(
        `Another install/e2e lock is active (${Math.round(ageMs / 1000)}s old). Wait or remove .playwright-e2e-install.lock if stale.`,
      );
    }
  }

  let mod;
  try {
    mod = await import('playwright-core');
  } catch (error) {
    throw new Error(`playwright-core import failed: ${error.message}. Run: npm run test:e2e:install`);
  }
  if (!mod?.chromium) {
    throw new Error('playwright-core loaded but chromium export missing. Run: npm run test:e2e:install');
  }
  console.log(JSON.stringify({ ok: true, playwrightCore: mod?.version || 'unknown' }));
}

void main().catch((error) => {
  console.error(`[verify-playwright-install] ${error.message}`);
  process.exit(1);
});