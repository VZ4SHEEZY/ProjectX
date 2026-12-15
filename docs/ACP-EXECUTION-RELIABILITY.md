# ACP execution reliability (CyBot → Grok Build)

**Symptom:** OpenClaw/ACP reports turn **timeout at 3600s** while CyberDope commits, deploys, and tests actually succeeded — the bridge ends the **conversation turn**, not necessarily the child shell.

## Root cause

| Factor | Effect |
|--------|--------|
| `agents.defaults.timeoutSeconds` (3600) | Caps **one** agent turn, not total autonomous work |
| Long gates in one turn | `backend npm test` (~8 min) + deploy + hosted Playwright (~20+ min) exceeds 3600s |
| `Await` / UI watcher | Aborts when context trims; **does not kill** durable-job children |
| `… \| tail` on gates | False exit 0; triggers **duplicate** re-runs |

Raising timeout further is **not** the fix — it only delays the same failure and hides missing checkpointing.

## Required architecture

1. **Durable subprocesses** — `scripts/cybot/durable-job.mjs` (lock file, `run.log`, `checkpoint.json`, `DONE:`/`FAILED:` tokens).
2. **One gate per turn** — `scripts/cybot/autonomous-dev-gate.mjs` (`list` / `next` / `run <id>`) with `~/.local/state/cybot/autonomous/cyberdope-direct/gate-checkpoint.json`.
3. **CI watcher** — `scripts/cybot/watch-github-ci.mjs <sha>` (never re-push identical green tree).
4. **Operator handoff** — end message includes `NEXT_GATE:` and checkpoint path; fresh ACP turn resumes without redoing completed `sha:gate` entries.

See **`docs/ORCHESTRATION-RELIABILITY.md`** and **`docs/DEVELOPMENT-CHECKPOINT.md`**.

## OpenClaw configuration (reference)

- Config: `~/.local/state/cybot/openclaw.json` — `agents.defaults.timeoutSeconds` (3600 as of 2026-12-11 audit).
- Report: `/home/cybot/reports/cybot-acp-timeout.txt`
- **Do not** rely on timeout increases for multi-hour development; decompose work instead.