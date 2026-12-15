# Staging data integrity and regression prevention

**Goal:** Demonstration creators, media, and social activity on **cyberdope_staging** stay available across autonomous development. Disposable QA/E2E data must not overwrite **review52** permanent review accounts or the **`cyberdope_v1_demo`** dataset.

## Data classes

| Class | Flags / tags | Policy |
|-------|----------------|--------|
| Permanent review | `qa_review52_*`, `PERMANENT_STAGING_QA_RUN_IDS` | No password rotation or delete without `force` |
| Demonstration dataset | `isStagingDemo`, `stagingDemoDataset: cyberdope_v1_demo`, post tags `demo_dataset_*` | **Additive upsert** by default; `replace: true` only for explicit operator rebuild |
| Disposable QA seed | `isQaAccount`, post tags `qa_ephemeral_{runId}` | Isolated from demo; may be rebuilt per run |
| AI / civilization | `isAiActor`, anchor tags | Idempotent seed scripts only |

## Commands

```bash
# Ensure demo content without wiping (hosted API)
npm run staging:demo:additive

# Inventory vs baseline minimums (hosted)
npm run staging:integrity:verify

# API latency snapshot (cold + warm)
npm run staging:api:benchmark

# Autonomous package gate (one step per invocation)
node scripts/cybot/autonomous-dev-gate.mjs next
```

## Regression coverage

| Layer | Spec / script |
|-------|----------------|
| Backend contracts | `backend/tests/staging-demo-seed.test.js`, `staging-data-inventory.test.js` |
| Hosted journeys | `e2e/hosted-staging-demo-integrity.spec.ts`, `hosted-staging-identity-factions-ai.spec.ts` |
| Visual baselines | `e2e/visual-regression-hosted-staging.spec.ts` → `e2e/visual-baselines/staging/` |

## Discover vs Explore

The **Discover** feed shows **playable video** posts only (`mp4` / Google sample bucket). **Images and text** from the demo dataset appear on **Explore** and profiles — an empty Discover with images still in the DB is usually **filtering**, not data loss.

## Root causes addressed (2026-12-15)

1. **Destructive demo re-seed** — `POST /api/qa/demo` used delete-then-create; now default **additive** upsert.
2. **Render cold start** — 503/hibernate; integrity gate wakes API before checks; feed UI retries once on transient errors.
3. **Video-only Discover** — documented; empty state directs users to Explore.

Baselines: `deployment/staging/known-good-inventory.json`.