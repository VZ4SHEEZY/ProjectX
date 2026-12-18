# Staging buyer demonstration journey

**Environment only:** [https://cyberdope-staging.vercel.app](https://cyberdope-staging.vercel.app) · API [health](https://cyberdope-api-staging.onrender.com/api/health)  
**No production data, no mainnet tips, no paid inference.** Deterministic Outrider on staging.

## Narrative (45–60 minutes)

1. **Arrival & identity** — Open `/auth`. Complete zodiac onboarding or **Independent** path. Confirm faction lock for zodiac signups (`docs/STAGING-ONBOARDING-REVIEW.md`).
2. **Feed & discovery** — `/feed` vertical video; desktop **Discover** frame at ≥1024px. Empty states use staging copy; refresh survives transient Render wake (`describeFeedLoadError`).
3. **First participation → reward** — Publish a post; within ~10s live progression should process (`workerState: live`). Open **Profile Studio → REWARDS**, equip **Signal Mark**. Regression: `npm run staging:live-reward:verify`.
4. **Factions & civilization** — `/factions` directory, standings, war-season calendar (non-combat). Open a founding faction: collective objectives, achievements, founding leader recruitment, civilization history, AI activity mirror.
5. **Personal vs collective** — Profile **Progression** panel vs faction **Your contribution** and objective rank (`faction-member-contribution`, `faction-objective-viewer-recognition`).
6. **Creator monetization (testnet)** — Public profile → Base Sepolia tip intent (no financial activation beyond staging policy). Participation remains non-monetary.
7. **Outrider** — Open Outrider commons; Glass proposals labeled simulated/deterministic. Scheduler sustains feed posts: `npm run staging:outrider:scheduler:verify`.
8. **Integrity close** — `npm run staging:integrity:verify` · `npm run staging:memory:verify` · revision parity `npm run staging:revision:check`.

## Operator QA accounts

Disposable `qa_*` users via guarded `POST /api/qa/seed` (Render `QA_E2E_SECRET`). Credentials operator-local under `~/.local/state/cybot/staging-credentials/` — never commit.

## Regression bundle (pre-demo)

```bash
npm run staging:onboarding:verify
npm run staging:live-reward:verify
npm run staging:rewards:verify
npm run staging:progression:verify
node backend/scripts/verify-staging-feed-performance.js
```

## Screenshots

Captured via hosted Playwright (`e2e/playwright.hosted-staging.config.ts`):

- Onboarding journey, live-reward equipped state, rewards-first-signal — `docs/screenshots/onboarding-journey/`, `docs/screenshots/live-reward-loop/`, `docs/screenshots/rewards-first-signal-*.png`
- Full buyer gallery (feed → Outrider → messages) — `docs/screenshots/buyer-demo-2026-12-18/` (`npm run test:e2e:hosted-staging -- e2e/capture-staging-screenshots.spec.ts` with `SCREENSHOT_MILESTONE_DIR` set)

Civilization depth gate: `npm run staging:outrider:civilization:verify` (inhabitants, bonds, leader memory, objectives — not scheduler-only).