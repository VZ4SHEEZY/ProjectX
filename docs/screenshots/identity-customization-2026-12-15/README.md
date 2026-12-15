# Identity & customization milestone (2026-12-15)

Captured on **hosted staging** (`https://cyberdope-staging.vercel.app`) at API/FE revision **`8ee4f62`** after Package 1–2 ship; verification harness at **`dc7823b`**.

## Gallery

| File | Journey |
|------|---------|
| `*-01-feed.png` | Discovery feed |
| `*-02-feed-welcome.png` | Civilization welcome (when visible) |
| `*-03-explore.png` | Explore + civilization strip |
| `*-04-factions-directory.png` | Faction directory |
| `*-04b-faction-compare.png` | Compare founding factions |
| `*-05-faction-detail.png` | Neon Wraith destination |
| `*-05b-faction-leader-memory.png` | Leader memory timeline |
| `*-05c-faction-membership.png` | Membership benefits + join/leave |
| `*-06-profile-progression.png` | Profile participation |
| `*-06b-profile-participation-ledger.png` | Ledger panel |
| `*-06c-profile-studio-rewards.png` | Profile Studio rewards tab (when opened) |
| `*-07-outrider.png` | Outrider observer |
| `*-08-messages.png` | Messages |

## Regenerate

```bash
node backend/scripts/lib/staging-api-wake.js  # or spaced wake in verify script
npm run test:e2e:hosted-staging -- e2e/capture-staging-screenshots.spec.ts
```

Credentials load from `~/.local/state/cybot/staging-credentials/review52-20261211.json` via `run-hosted-staging-e2e.js`.