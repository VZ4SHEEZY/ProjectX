# Drips & Discover — owner review checklist (staging)

**Checkpoint branch:** `discover-direct` · **Staging FE/API:** [cyberdope-staging.vercel.app](https://cyberdope-staging.vercel.app)

**Full OAT matrix:** [OWNER-ACCEPTANCE-TESTING-STAGING.md](./OWNER-ACCEPTANCE-TESTING-STAGING.md) · **Production blockers:** [PRODUCTION-ACTIVATION-BLOCKERS.md](./PRODUCTION-ACTIVATION-BLOCKERS.md)  
**Flag:** `VITE_DRIPS_MEMORIES_ENABLED=true` (staging only). Production unchanged.

## Before you open links

- Log in with review52 (or operator staging credentials).
- Allow ~30s for Render API wake on cold start.
- Optional: ensure demo media exists — `npm run staging:demo:additive` (additive, does not wipe QA accounts).

## Interaction checklist

| # | URL | Expected behavior |
|---|-----|-------------------|
| 1 | [/feed](https://cyberdope-staging.vercel.app/feed) | Desktop Discover shows **video/image** transmission (not text-only QA). **Drip overlay** + “Open transmission”; one tap reveals media; play works after reveal. |
| 2 | [/explore](https://cyberdope-staging.vercel.app/explore) | Grid tiles show **Drip preview**; **single tap** peels drip and opens post viewer (no second tap). |
| 3 | [/drip-gallery](https://cyberdope-staging.vercel.app/drip-gallery) | All **eight families** visible (documentation route; no purchase UI). |
| 4 | CREATE → composer | **Drip style** picker; **unlocked** vs **locked** (padlock) styles; publish sends authorized `dripStyleId`. |
| 5 | PROFILE STUDIO → **rewards** | **Default Drip style** fieldset; preview + save persists `dripCosmetics.defaultDripStyleId`; used when post has no override. |

## Screenshots (hosted E2E)

Capture:

```bash
SCREENSHOT_MILESTONE_DIR=docs/screenshots/drips-2026-12-18 \
  npm run test:e2e:hosted-staging -- e2e/capture-drip-styles.spec.ts
```

Files use `*-desktop-hosted.png` and `*-mobile-hosted.png` suffixes.

## Explicitly out of scope (roadmap only)

- Drip Studio designer marketplace  
- Premium cosmetic **purchases**, checkout, NFTs, tips execution beyond existing staging policy  
- Seasonal paid collections  

## Regression gates (operator)

```bash
npm run staging:revision:check
npm run staging:rewards:verify
npm run staging:integrity:verify   # when exercising demo dataset
cd backend && npm test
npm run build && ./node_modules/.bin/tsc --noEmit
```

## Buyer-readiness note

Drips **P0 staging prototype** is demonstrable; full **V1 product readiness** still requires production-flag isolation proof, sustained mobile perf budgets, and roadmap packages beyond this creative shell (memories ledger, faction packs, purchases). See `docs/BUYER-READINESS-AUDIT-DRIPS-2026-12-18.md`.