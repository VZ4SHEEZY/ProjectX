# Autonomous development checkpoints

**Purpose:** Resume work without re-running successful gates or duplicating deploys.

## Reliability note (2026-12-14)

| Symptom | Meaning | Action |
|---------|---------|--------|
| `Await` task **aborted** on long shell | UI/context watcher timeout | Read terminal log + `NPM_TEST_EXIT=` / exit code — **not** a failed test unless exit ≠ 0 |
| Backend suite ~8–9 min on Bob | Normal | Use `tee` log; poll `ℹ fail 0` in log |
| Staging HTTP **429** | Rate limit on rapid health/login polls | Space requests 2–3s; use single login token per verification script |
| Piped to `tail` shows exit 0 | **False green** | Use `durable-job.mjs` or `tee` + real exit code |

**Durable jobs:** `docs/ORCHESTRATION-RELIABILITY.md` · `node scripts/cybot/durable-job.mjs <id> '<cmd>'`

## Last CI / deploy targets

| Target | Commit | Status |
|--------|--------|--------|
| `discover-direct` CI | `01cfb71` | ✅ Actions run 49420172218 (Frontend, Backend, Isolated E2E) |
| Vercel preview (branch) | `01cfb71` | ✅ GitHub commit status **success** (project-x preview) |
| `feature/cyberdope-current` | `01cfb71` | pushed; Render staging API deploy manual if autoDeploy off |

## Last completed gates

| Gate | Result | Commit (when applicable) |
|------|--------|---------------------------|
| Package 0 founding leaders | 324 tests, staging `1812daf` | `1812daf`, `acd55be` |
| Package 1 visible AI | 326 tests, tsc 0 | **`4c2d74d`** deployed (API+FE parity) |
| Staging seed + bridge profiles | `staging:outrider:seed` | 22 AI inhabitants API-verified |

## Staging verification commands

```bash
npm run staging:outrider:seed    # personas + bridge profiles
npm run staging:outrider:cycle   # proposal → publish → mirror
npm run staging:revision:check
```

## Do not repeat unless code or staging DB changed

- Full `npm test` after identical tree
- `staging:outrider:cycle` more than once per deploy without code delta