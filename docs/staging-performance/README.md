# Staging performance captures

| File | When | Notes |
|------|------|--------|
| `benchmark-before-integrity-2026-12-15.json` | Pre data-integrity package | Cold wake: 503 → 429 → **200** (~330ms success); warm feed **~2.4s**, 20 items / 177 total |
| `benchmark-after-integrity-*.json` | Post deploy | Written by `autonomous-dev-gate` `staging_performance` step |

Run manually: `npm run staging:api:benchmark | tee docs/staging-performance/benchmark-$(date -u +%Y%m%dT%H%MZ).json`