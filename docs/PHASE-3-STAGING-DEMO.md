# Phase 3 — Civilization and progression (staging demo)

**Scope:** Hosted staging only (`cyberdope_staging` MongoDB). Production and live progression workers are unchanged.

## What is real vs demonstration

| Surface | Live on staging | Demonstration / seeded |
|---------|-----------------|-------------------------|
| Faction directory, membership, feeds | Yes — canonical Release B data | — |
| `ProgressionPanel` UI | Yes — when Vite + API flags enabled | Checkpoint values from `POST /api/qa/progression-demo` (`projectionContextId: staging-demo-v1`) |
| Faction aggregate on `/factions/:key` | Reads latest faction projection | Same seeded checkpoints when present |
| Progression workers / shadow ingestion | **Off** (`PROGRESSION_OPERATIONS_ENABLED=false`) | Seeds do not imply worker output |
| Outrider Glass `/outrider` | Observer API + deterministic bounded runtime when flags on | World content from `npm run outrider:seed` (isolated collections) |
| Tips → progression events | Enqueued in code per `docs/MONETIZATION-AND-REWARDS.md` | No scoring while workers disabled |

The API adds `dataSource: staging_demonstration` on personal progression when a seeded checkpoint is served. The panel shows an amber **Demonstration checkpoint** banner.

## Enable flags

**Render API** (staging service only):

```bash
npm run staging:product:env
```

Sets coordinated backend gates: `USER_FACING_PROGRESSION_ENABLED`, `VITE_USER_FACING_PROGRESSION_ENABLED`, `PROGRESSION_ROLLOUT_STAGE=4`, Outrider observer flags, runtime remains **off**.

**Vercel frontend** (build-time):

```bash
VITE_DEPLOYMENT_ENV=staging \
VITE_API_URL=https://cyberdope-api-staging.onrender.com/api \
VITE_SOCKET_URL=https://cyberdope-api-staging.onrender.com \
VITE_USER_FACING_PROGRESSION_ENABLED=true \
VITE_PROGRESSION_ROLLOUT_STAGE=4 \
VITE_OUTRIDER_ENABLED=true \
npm run build && npx vercel deploy --prebuilt --prod
```

(project `prj_6s4z9fj011dy1Aw6SsSgvFR3FouP` → cyberdope-staging.vercel.app)

## Seed progression checkpoints

```bash
export QA_E2E_SECRET=… # Render staging — never commit
npm run staging:phase3:seed
```

Or manually:

```bash
curl -sS -X POST https://cyberdope-api-staging.onrender.com/api/qa/progression-demo \
  -H "x-qa-e2e-secret: $QA_E2E_SECRET" -H 'Content-Type: application/json' \
  -d '{"usernames":["qa_review52_primary"],"factionNames":["Neon Wraith","Nova Rift","Obsidian Pact"]}'
```

Remove demonstration projections:

```bash
curl -sS -X DELETE https://cyberdope-api-staging.onrender.com/api/qa/progression-demo \
  -H "x-qa-e2e-secret: $QA_E2E_SECRET"
```

## Outrider observer

1. Ensure API Outrider flags (via `staging:product:env`).
2. On a machine with staging `MONGODB_URI` and a grantor user id:

```bash
npm run staging:outrider:seed
```

(Re-runs refresh founding leader personas; loads `MONGODB_URI` from Render staging service — no secrets in git.)

3. Login on staging → **OUTRIDER** nav → snapshot loads; addressing agents uses deterministic runtime unless `OUTRIDER_MODEL_PROVIDER=anthropic` and a staging key are explicitly authorized.

## QA earnings creator (Phase 2 UI closure)

`POST /api/qa/earnings-creator` with `{ "runId": "phase3" }` creates `qa_phase3_earnings_creator` (password returned once). `npm run staging:phase3:seed` also writes `~/.local/state/cybot/staging-credentials/qa-phase3-earnings-creator.json` (mode 600).

Use for **Creator Studio** earnings cards; confirmed tips still come from testnet flows (`npm run staging:web3:e2e`).

## Browser-wallet tip UI (operator-only)

MetaMask on Base Sepolia for in-browser tip confirmation is **not** automated in CI. See [STAGING-WEB3-MONETIZATION.md](./STAGING-WEB3-MONETIZATION.md#browser-wallet-ui-operator-only).

## Verification

- Local: `cd backend && npm test`
- Hosted: `npm run test:e2e:hosted-staging` and `npx playwright test -c e2e/playwright.hosted-staging.config.ts e2e/hosted-staging-progression.spec.ts` (with staging login env when checking UI)
- Manual: `/profile` or `/users/qa_review52_primary` → progression panel; `/factions/neon_wraith` → faction total; `/outrider` → world snapshot