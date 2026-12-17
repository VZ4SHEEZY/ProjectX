#!/usr/bin/env node
/**
 * Bounded autonomous development gates — one gate per invocation.
 * Survives ACP/Cursor turn timeouts; OpenClaw launches the next gate on a fresh turn.
 */
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = process.env.CYBOT_JOB_CWD || path.resolve(__dirname, '../..');
const STATE = path.join(process.env.HOME || '/tmp', '.local/state/cybot/autonomous/cyberdope-direct');
const checkpointPath = path.join(STATE, 'gate-checkpoint.json');

const GATES = [
  { id: 'tree_clean', label: 'Working tree matches last shipped commit', maxMinutes: 2 },
  { id: 'backend_test', label: 'backend npm test', maxMinutes: 15 },
  { id: 'ci_green', label: 'GitHub Actions green for HEAD', maxMinutes: 25 },
  { id: 'vercel_preview', label: 'Vercel git preview READY (project-x)', maxMinutes: 20 },
  { id: 'staging_parity', label: 'staging revision parity', maxMinutes: 8 },
  { id: 'staging_data_integrity', label: 'staging demo inventory vs baseline', maxMinutes: 6 },
  { id: 'staging_memory_continuity', label: 'AI bond and Outrider memory continuity', maxMinutes: 4 },
  { id: 'staging_onboarding', label: 'hosted new-user onboarding journey', maxMinutes: 28 },
  { id: 'staging_rewards', label: 'rewards participation + outrider sustain', maxMinutes: 45 },
  { id: 'staging_live_reward', label: 'live progression earn-equip loop', maxMinutes: 22 },
  { id: 'staging_performance', label: 'staging API benchmark capture', maxMinutes: 6 },
  { id: 'hosted_verify', label: 'hosted Playwright identity/factions/AI', maxMinutes: 20 },
  { id: 'hosted_demo_integrity', label: 'hosted demo feed + explore integrity', maxMinutes: 12 },
  { id: 'screenshot_gallery', label: 'hosted screenshot gallery', maxMinutes: 25 },
];

async function readCp() {
  if (!existsSync(checkpointPath)) {
    return { commit: null, completed: [], lastGate: null, updatedAt: null };
  }
  return JSON.parse(await readFile(checkpointPath, 'utf8'));
}

async function writeCp(patch) {
  await mkdir(STATE, { recursive: true });
  const prev = await readCp();
  const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
  await writeFile(checkpointPath, `${JSON.stringify(next, null, 2)}\n`);
  return next;
}

function gitSha() {
  const r = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' });
  return r.stdout?.trim() || null;
}

function run(cmd, opts = {}) {
  const r = spawnSync(cmd, { shell: true, cwd: REPO, encoding: 'utf8', stdio: 'pipe', ...opts });
  return { code: r.status ?? 1, stdout: r.stdout || '', stderr: r.stderr || '' };
}

async function runGate(gateId, sha) {
  switch (gateId) {
    case 'tree_clean': {
      const status = run('git status --porcelain');
      if (status.code !== 0) return { ok: false, detail: status.stderr };
      if (status.stdout.trim()) {
        return { ok: false, detail: `uncommitted changes:\n${status.stdout.slice(0, 400)}` };
      }
      return { ok: true, detail: 'clean' };
    }
    case 'backend_test': {
      const r = run('cd backend && npm test', { timeout: 14 * 60_000 });
      const fail = /ℹ fail ([1-9])/m.exec(r.stdout + r.stderr);
      return { ok: r.code === 0 && !fail, detail: fail ? fail[0] : `exit=${r.code}` };
    }
    case 'ci_green': {
      const short = sha.slice(0, 7);
      const r = run(`node scripts/cybot/watch-github-ci.mjs ${short} discover-direct`, { timeout: 24 * 60_000 });
      return { ok: r.code === 0 && r.stdout.includes('DONE:'), detail: (r.stdout + r.stderr).trim().slice(-400) };
    }
    case 'vercel_preview': {
      const short = sha.slice(0, 7);
      const r = run(`node scripts/cybot/watch-vercel-preview.mjs ${short} discover-direct`, { timeout: 19 * 60_000 });
      return { ok: r.code === 0 && r.stdout.includes('DONE:'), detail: (r.stdout + r.stderr).trim().slice(-400) };
    }
    case 'staging_parity': {
      const r = run('node backend/scripts/verify-staging-revision-parity.js', { timeout: 6 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-500) || r.stderr.slice(-300) };
    }
    case 'staging_data_integrity': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      run('node backend/scripts/run-staging-demo-additive.js', { timeout: 4 * 60_000 });
      const r = run('node backend/scripts/verify-staging-data-integrity.js', { timeout: 4 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-600) || r.stderr.slice(-300) };
    }
    case 'staging_memory_continuity': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      const r = run('npm run staging:memory:verify', { timeout: 3 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-500) || r.stderr.slice(-300) };
    }
    case 'staging_onboarding': {
      const r = run('npm run staging:onboarding:verify', { timeout: 26 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-600) || r.stderr.slice(-300) };
    }
    case 'staging_rewards': {
      const r = run('npm run staging:rewards:verify', { timeout: 44 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-700) || r.stderr.slice(-300) };
    }
    case 'staging_live_reward': {
      const r = run('npm run staging:live-reward:verify', { timeout: 21 * 60_000 });
      const ok = r.code === 0 && r.stdout.includes('"ok": true');
      return { ok, detail: r.stdout.slice(-700) || r.stderr.slice(-300) };
    }
    case 'staging_performance': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      const outPath = `docs/staging-performance/benchmark-${sha.slice(0, 7)}.json`;
      const r = run(`node backend/scripts/staging-api-benchmark.js > ${outPath}`, { timeout: 4 * 60_000 });
      return { ok: r.code === 0, detail: outPath };
    }
    case 'hosted_verify': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      run('npm run staging:ai-social:anchor', { timeout: 3 * 60_000 });
      const r = run(
        'npm run test:e2e:hosted-staging -- e2e/hosted-staging-identity-factions-ai.spec.ts --project=desktop-hosted',
        { timeout: 18 * 60_000 },
      );
      return { ok: r.code === 0, detail: `exit=${r.code}` };
    }
    case 'hosted_demo_integrity': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      const r = run(
        'npm run test:e2e:hosted-staging -- e2e/hosted-staging-demo-integrity.spec.ts --project=desktop-hosted',
        { timeout: 12 * 60_000 },
      );
      return { ok: r.code === 0, detail: `exit=${r.code}` };
    }
    case 'screenshot_gallery': {
      run('node backend/scripts/wait-staging-api.js', { timeout: 3 * 60_000 });
      const r = run(
        'npm run test:e2e:hosted-staging -- e2e/capture-staging-screenshots.spec.ts --project=desktop-hosted --retries=1',
        { timeout: 22 * 60_000 },
      );
      return { ok: r.code === 0, detail: `exit=${r.code}` };
    }
    default:
      return { ok: false, detail: 'unknown gate' };
  }
}

const [mode, arg] = process.argv.slice(2);
const sha = gitSha();

if (mode === 'list') {
  const cp = await readCp();
  for (const g of GATES) {
    const done = cp.completed?.includes(`${sha}:${g.id}`);
    console.log(`${done ? '✓' : '○'} ${g.id} — ${g.label} (~${g.maxMinutes}m)`);
  }
  process.exit(0);
}

if (mode === 'next') {
  const cp = await readCp();
  if (cp.commit && cp.commit !== sha) {
    await writeCp({ commit: sha, completed: [], lastGate: null });
  } else if (!cp.commit) {
    await writeCp({ commit: sha });
  }
  const fresh = await readCp();
  const next = GATES.find(g => !fresh.completed?.includes(`${sha}:${g.id}`));
  if (!next) {
    console.log(`DONE: all gates complete for ${sha}`);
    process.exit(0);
  }
  console.log(`NEXT_GATE: ${next.id} sha=${sha}`);
  process.exit(0);
}

if (mode === 'run' && arg) {
  const gate = GATES.find(g => g.id === arg);
  if (!gate) {
    console.error(`Unknown gate ${arg}`);
    process.exit(2);
  }
  const cp = await readCp();
  const key = `${sha}:${gate.id}`;
  if (cp.completed?.includes(key)) {
    console.log(`SKIP: ${gate.id} already complete for ${sha}`);
    process.exit(0);
  }
  await writeCp({ commit: sha, lastGate: gate.id, phase: 'running' });
  const result = await runGate(gate.id, sha);
  if (result.ok) {
    const completed = [...(cp.completed || []).filter(k => !k.startsWith(`${sha}:`)), key];
    await writeCp({ completed, lastGate: gate.id, phase: 'completed', lastDetail: result.detail });
    console.log(`DONE: gate ${gate.id} sha=${sha}`);
    process.exit(0);
  }
  await writeCp({ phase: 'failed', lastGate: gate.id, lastDetail: result.detail });
  console.log(`FAILED: gate ${gate.id} sha=${sha} ${result.detail}`);
  process.exit(1);
}

console.error('Usage: autonomous-dev-gate.mjs list|next|run <gate-id>');
process.exit(2);