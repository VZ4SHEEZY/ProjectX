# OpenClaw → Cursor orchestration reliability

**Problem:** Conversational turns can end while subprocesses continue. The Cursor **`Await`** tool watches a **task id**, not the underlying shell exit code, and **aborts** when the turn is context-trimmed or deemed inactive. Piping commands to `tail` masks real exit codes (`playwright` failure + `tail` success → false green).

## Architecture (as deployed today)

| Layer | Role | Failure mode |
|-------|------|----------------|
| OpenClaw | Launches Cursor bridge tasks; Telegram `CYBOT_RESULT_*` | Message delivered even if Cursor turn truncated |
| Cursor Agent | Shell, `Await`, background tasks | Turn interrupt ≠ process kill |
| `playwright.config.ts` / CI | Isolated vs hosted suites | Wrong suite → red CI (fixed: `testIgnore: hosted-staging`) |
| This repo `scripts/cybot/` | Durable jobs + CI watcher | Survives watcher abort |

## Required practices

1. **Never conclude from `Await` abort alone** — read terminal log / `checkpoint.json` / `run.log`.
2. **Do not pipe long gates to `tail`** — use `tee` to a log file; check `${PIPESTATUS[0]}` or durable-job exit.
3. **Long gates (>3 min)** — run via `node scripts/cybot/durable-job.mjs <id> '<command>'` (background).
4. **CI verification** — `node scripts/cybot/watch-github-ci.mjs <sha>` emits `DONE:` / `FAILED:` tokens for monitors.
5. **Duplicate prevention** — durable-job `lock.pid`; kill stale pid before re-run.
6. **Recovery cap** — `CYBOT_JOB_MAX_RECOVERIES` (default 3) then escalate as genuine blocker.
7. **Checkpoints** — `~/.local/state/cybot/jobs/<job-id>/checkpoint.json` records phase, exitCode, attempts.

## Commands

```bash
# Backend suite (durable)
node scripts/cybot/durable-job.mjs backend-test-'$(git rev-parse --short HEAD)' \
  'cd backend && npm test 2>&1 | tee ~/.local/state/cybot/jobs/backend-test/run.log; exit ${PIPESTATUS[0]}'

# Resume status
cat ~/.local/state/cybot/jobs/<job-id>/checkpoint.json

# Watch GitHub CI for current commit
node scripts/cybot/watch-github-ci.mjs $(git rev-parse --short HEAD) discover-direct
```

## Controlled interruption test (required after changes)

1. Start: `node scripts/cybot/durable-job.mjs interrupt-test 'sleep 45 && echo OK > /tmp/cybot-interrupt-ok'`
2. Note `childPid` in checkpoint; do **not** wait on `Await`.
3. After ~10s, simulate watcher loss (stop awaiting only).
4. Verify: process still running (`kill -0 <childPid>`), log growing.
5. After completion: checkpoint `phase=completed`, `exitCode=0`, `/tmp/cybot-interrupt-ok` exists.

## Package autonomy

Approved packages chain via `docs/DEVELOPMENT-CHECKPOINT.md`: push → CI watcher `DONE` → staging parity → next package. Do not restart completed gates unless tree or staging DB changed.

## ACP / 3600s turn ceiling (do not “fix” by raising timeout)

OpenClaw `agents.defaults.timeoutSeconds=3600` caps **one conversational turn**, not total project time. A single turn that runs **backend suite (~8 min) + deploy + hosted Playwright (~15–25 min) + screenshots** can exceed 3600s even when work succeeds — the bridge then reports **timeout** while subprocesses finish in the background.

**Correct pattern:**

1. **One bounded gate per turn** — `node scripts/cybot/autonomous-dev-gate.mjs next` then `run <gate-id>`, or `durable-job.mjs` for ad-hoc commands.
2. **Persist progress** — `~/.local/state/cybot/autonomous/cyberdope-direct/gate-checkpoint.json` records `sha:gate` completions; skip finished gates on resume.
3. **No duplicate jobs** — durable-job `lock.pid`; autonomous gate refuses re-run of completed `sha:gate`.
4. **Handoff message** — end turn with `NEXT_GATE: …` / checkpoint path so Telegram/ACP can spawn a fresh turn without redoing green CI.
5. **Never pipe gates to `tail`** — false green + wasted re-runs.

```bash
node scripts/cybot/autonomous-dev-gate.mjs list
node scripts/cybot/autonomous-dev-gate.mjs next
node scripts/cybot/autonomous-dev-gate.mjs run staging_parity
```