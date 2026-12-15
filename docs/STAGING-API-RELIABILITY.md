# Staging API reliability

**Service:** `cyberdope-api-staging` · Render id `srv-dahgb0vqj5pc73ajc9sg` · **plan: free** (Oregon).

## Observed failure modes (measured 2026-12-15)

| Symptom | HTTP | Signal | Root cause |
|---------|------|--------|------------|
| QA/demo seed fails; empty body | **503** | `x-render-routing: hibernate-wake-error` | Render **free-tier hibernate** — instance asleep or wake race |
| Rapid health/login polls | **429** | Cloudflare HTML / empty | **Edge rate limit** triggered by burst automation (not app `express-rate-limit`) |
| Slow feed first paint | **200** after wake | Health ~0.3s when warm | Cold start after hibernate + normal Mongo round-trips |
| App rate limit | **429** | `RateLimit-*` headers | Global limiter **500/15m** staging (`RATE_LIMIT_MAX` up to 600) — excludes `/api/health` |

`/api/health` is mounted **before** `express-rate-limit` in `backend/server.js`, so Render probes and a single wake probe do not trip application rate limits.

## What is *not* the primary issue

- MongoDB connectivity when the instance is **awake** (health ~300ms, revision stable).
- Missing compound index on public feed (`Post` index `{ status: 1, visibility: 1, createdAt: -1 }` exists).
- Progression shadow worker on staging (`PROGRESSION_OPERATIONS_ENABLED=false`).

## Operator practices (no infra spend)

1. **Wake before writes:** `npm run staging:api:benchmark` or scripts that call `waitForStagingApiReady()` (10s spacing, up to ~4 min).
2. **Never burst** health/login from CI watchers + seed scripts + Playwright in the same second — space 2–3s minimum.
3. **Treat 503 + hibernate header** as “wait and retry”, not “redeploy” or “raise rate limits”.
4. **Keep Outrider scheduler bounded** (`OUTRIDER_SCHEDULER_INTERVAL_MS=120000`, `OUTRIDER_MAX_AGENTS_PER_RUN=2`) — already staging defaults.

Upgrading off Render **free** (always-on instance) requires explicit approval and spend.

## Measurement

```bash
npm run staging:api:benchmark
```

Records wake attempts, post-warm burst (5× at 2s), login + for-you feed latency, and revision.