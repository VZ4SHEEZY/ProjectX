# Staging live progression (earn → equip)

## Configuration discrepancy (resolved 2026-12-17)

**Symptom:** Hosted checks showed `CYBERDOPE_STAGING_PROGRESSION_LIVE=true`, `PROGRESSION_SHADOW_WORKER_ENABLED=true`, and `PROGRESSION_LIVE_PIPELINE_ENABLED=true`, but `PROGRESSION_OPERATIONS_ENABLED=false`.

**Cause (not a code regression):** `backend/scripts/apply-render-staging-product-env.js` historically forced the global operations kill switch **off** for Phase 3 buyer-demo safety (`docs/PHASE-3-STAGING-DEMO.md`), while leaving presentation-oriented flags on. The in-process shadow worker in `backend/server.js` only starts when **both** `PROGRESSION_OPERATIONS_ENABLED` and `PROGRESSION_SHADOW_WORKER_ENABLED` are true (`resolveApiShadowWorkerStart`).

**Restore path:** `npm run staging:progression:enable` (Render `srv-dahgb0vqj5pc73ajc9sg` only). Product env script now keeps `PROGRESSION_OPERATIONS_ENABLED=true` aligned with the worker enable script so a routine product-env apply does not silently queue-only the outbox again.

**Not used:** `staging_demonstration` projection seeds or `POST /api/qa/progression-demo` for the live reward loop — legitimate activity → outbox → live pipeline → `signal_mark` (L1).

## Architecture

- **Ingestion:** Domain writes enqueue `progression_outbox` rows (e.g. `creation.published` on post create).
- **Processing:** Staging API process runs the shadow worker when gates pass (`backend/progression/operations/api-worker.js`).
- **Presentation:** `GET /api/progression/users/:id` reads `ProgressionProjection`; unlocks from `backend/progression/product/config.js` (Signal Mark at L1).
- **Customization:** Profile Studio persists `layout.progressionCosmetics`; server strips unauthorized badges via `authorizeProgressionCosmetics`.

## Permanent regression

```bash
npm run staging:progression:verify   # Render env attestation
npm run staging:live-reward:verify   # env + hosted e2e/hosted-staging-live-reward-loop.spec.ts
node scripts/cybot/autonomous-dev-gate.mjs run staging_live_reward
```

Production isolation unchanged: dedicated Render worker service stays suspended; no production env writes; `PAYMENT_EXECUTION_ENABLED=false` on staging.