# Drips milestone — 2026-12-18

Staging-only (`VITE_DRIPS_MEMORIES_ENABLED`). Capture after deploy:

```bash
SCREENSHOT_MILESTONE_DIR=docs/screenshots/drips-2026-12-18 \
  npm run test:e2e:hosted-staging -- e2e/capture-drip-styles.spec.ts --project=desktop-hosted
```

| Asset | Description |
|-------|-------------|
| `family-*-{desktop|mobile}-hosted.png` | Eight effect families via `/drip-gallery` |
| `*-desktop-hosted.png` / `*-mobile-hosted.png` | Discover, Explore, feed reveal, picker, Theme Editor |
| `creator-drip-picker-*` | Locked vs unlocked `data-testid` rows in composer |
| `theme-editor-drip-default-*` | Profile Studio default Drip + preview |

Review: [staging feed](https://cyberdope-staging.vercel.app/feed) · [explore](https://cyberdope-staging.vercel.app/explore) · [family gallery](https://cyberdope-staging.vercel.app/drip-gallery)