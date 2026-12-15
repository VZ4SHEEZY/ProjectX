# Autonomous development checkpoints

**Purpose:** Resume work without re-running successful gates or duplicating deploys.

## Reliability note (2026-12-14)

| Symptom | Meaning | Action |
|---------|---------|--------|
| `Await` task **aborted** on long shell | UI/context watcher timeout | Read terminal log + `NPM_TEST_EXIT=` / exit code — **not** a failed test unless exit ≠ 0 |
| Backend suite ~8–9 min on Bob | Normal | Use `tee` log; poll `ℹ fail 0` in log |
| Staging HTTP **429** | Cloudflare burst or app limiter | `docs/STAGING-API-RELIABILITY.md` — space wake probes **≥10s** |
| Staging HTTP **503** empty | `hibernate-wake-error` | Render **free** plan sleep; `npm run staging:api:benchmark` |
| Piped to `tail` shows exit 0 | **False green** | Use `durable-job.mjs` or `tee` + real exit code |

**Durable jobs:** `docs/ORCHESTRATION-RELIABILITY.md` · `node scripts/cybot/durable-job.mjs <id> '<cmd>'`

## Last CI / deploy targets

| Target | Commit | Status |
|--------|--------|--------|
| Hosted staging FE+API (features) | `8ee4f62` | ✅ dimension spotlight, faction join/memory, bounded AI social · https://cyberdope-staging.vercel.app |
| Verification harness | `dc7823b` | ✅ hosted Playwright + gallery `docs/screenshots/identity-customization-2026-12-15/` |
| Hosted staging FE+API | `2a1a0a1` | ✅ participation ledger + ledger UI · https://cyberdope-staging.vercel.app |
| Hosted staging API | `3f5385d` | Render **free** hibernate (`hibernate-wake-error`); use `staging:api:benchmark` + spaced wake |
| Staging datasets | 2026-12-15 | ✅ `staging:demo:seed`, `staging:phase3:seed`, `staging:outrider:seed` (22 agents, 16 demo posts) |
| UX milestone gallery | `ec5468f` | `docs/screenshots/ux-milestone-2026-12-15/` desktop + mobile (8 each) |
| CI | `0414098` | ✅ run 49444321388 |
| Wallet UI E2E | `3f5385d` | ✅ 6/6 isolated (desktop+mobile) · tip testids + creator profile path |
| Hosted smoke | `3f5385d` | ✅ desktop; mobile occasional flake on long walkthrough |
| Screenshots | `3f5385d` | `docs/screenshots/ux-2026-12-14/` |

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