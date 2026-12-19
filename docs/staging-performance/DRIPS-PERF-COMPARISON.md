# Drips performance comparison (staging milestone)

| Layer | Drips **on** (staging) | Drips **off** baseline |
|-------|------------------------|------------------------|
| **API** For You `limit=20` | Median **~974–1089 ms** warm (`drip-performance-2026-12-19.json`, `feed-performance-2026-12-19.json`) | Same API; curation unchanged — overlay is FE-only |
| **FE** user-visible feed shell | Hosted Playwright **&lt; 12 s** budget (`hosted-staging-feed-ux-performance.spec.ts`, passed Dec 19) | Production FE: `VITE_DRIPS_MEMORIES_ENABLED=false` — no `drip-media-shell` |
| **Bundle** | Staging build includes `DripCanvas` chunk (~6.5 kB gzip) | Production build omits drip UI paths when flag off |

Capture:

```bash
npm run staging:drip:performance
npm run staging:feed:performance
npm run test:e2e:hosted-staging -- e2e/hosted-staging-feed-ux-performance.spec.ts
```