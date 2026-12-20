# Render staging API exit status 1 (2026-12-20)

**Service:** `srv-dahgb0vqj5pc73ajc9sg` · **Branch deploy:** `c202e41` live (`dep-dcjrv2ifngtc73esop90`)

## Observed

Render emailed **instance exited with status 1** while `deploy_ended` reported **succeeded** for commit `c202e41`.

Events API (`GET /v1/services/.../events`) showed alternating `server_failed` (`nonZeroExit: 1`, `evicted: false`) and `server_available` on instance `srv-dahgb0vqj5pc73ajc9sg-w9qdk` during and after rollout.

## Classification

| Cause | Ruled in / out |
|-------|----------------|
| Normal hibernate-only | **Out** — failures persisted while health returned 200 between events |
| Build failure | **Out** — `build_ended` / `deploy_ended` succeeded |
| Dependency install | **Out** — build succeeded |
| **Application startup `process.exit(1)`** | **Likely** — `connectDB().catch` in `server.js` exits 1 when Mongo `serverSelectionTimeoutMS` (10s) fails on cold Atlas during Render wake / deploy overlap |
| Env misconfiguration | **Out** — warm health + auth + feeds OK at `c202e41` |
| Resource OOM | **Unlikely** — exit code reported as **1**, not 137 |

## Mitigation shipped

`connectDB` on **staging** retries Mongo connect up to **5** times with backoff before `process.exit(1)`.

## Operator verification

```bash
npm run staging:revision:check
node backend/scripts/wait-staging-api.js
curl -sS https://cyberdope-api-staging.onrender.com/api/health
npm run staging:progression:verify
npm run staging:integrity:verify
```

Treat new `server_failed` events with **stable health** as rollout noise only if they cease within one interval after deploy; sustained loops require Render dashboard runtime logs.