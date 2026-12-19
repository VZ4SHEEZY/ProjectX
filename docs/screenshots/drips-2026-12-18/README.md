# Drips milestone — 2026-12-18

Staging-only (`VITE_DRIPS_MEMORIES_ENABLED`). Capture after deploy:

```bash
SCREENSHOT_MILESTONE_DIR=docs/screenshots/drips-2026-12-18 \
  npm run test:e2e:hosted-staging -- e2e/capture-drip-styles.spec.ts --project=desktop-hosted
```

| Asset | Description |
|-------|-------------|
| `family-*.png` | Eight effect families via `/drip-gallery` |
| `drip-family-gallery-grid.png` | Full gallery page |
| `explore-drip-*.png` | Explore grid invitation + tap reveal |
| `explore-content-open.png` | Second tap opens post viewer after drip reveal |
| `feed-drip-*.png` | Discover feed tap-to-reveal (requires playable media in For You; staging QA text posts may skip) |
| `creator-drip-picker*.png` | Post composer style selector |

Review: [staging feed](https://cyberdope-staging.vercel.app/feed) · [explore](https://cyberdope-staging.vercel.app/explore) · [family gallery](https://cyberdope-staging.vercel.app/drip-gallery)