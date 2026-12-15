# UX milestone gallery — 2026-12-15

Hosted **https://cyberdope-staging.vercel.app** captures from `e2e/capture-staging-screenshots.spec.ts`.

| File pattern | Surface |
|--------------|---------|
| `desktop-01-feed.png` | Discover feed |
| `desktop-02-feed-welcome.png` | First-run welcome banner (if visible) |
| `desktop-03-explore.png` | Explore grid |
| `desktop-04-factions-directory.png` | Faction directory + standings |
| `desktop-05-faction-detail.png` | Neon Wraith detail (diplomacy / AI activity) |
| `desktop-06-profile-progression.png` | Profile + progression panel |
| `desktop-07-outrider.png` | Outrider Glass |
| `desktop-08-messages.png` | Messages inbox |
| `mobile-*` | Same flows, Pixel 7 viewport |

Regenerate:

```bash
export STAGING_LOGIN_EMAIL=… STAGING_LOGIN_PASSWORD=…
npx playwright test -c e2e/playwright.hosted-staging.config.ts capture-staging-screenshots.spec.ts
```