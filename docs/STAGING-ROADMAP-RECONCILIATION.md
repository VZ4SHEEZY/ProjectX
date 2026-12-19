# Staging roadmap reconciliation (buyer-ready)

**Checkpoint:** superseded for OAT by **`docs/BUYER-DEMO-BASELINE.md`** (`4dcf2bb`, 2026-12-19). Below is historical context.

**Checkpoint (archived):** visual polish cycle on `discover-direct` (post `a21154f`).  
**Session hours (2026-12-18):** ~5.5h cumulative · **Remaining:** ~14–32h (sub-2s warm feed median, mobile buyer 07–08, memory-fragment prototype flag, touch-target pass).  
**Staging:** [app](https://cyberdope-staging.vercel.app) · [API health](https://cyberdope-api-staging.onrender.com/api/health)

## Verified gates (this session)

| Gate | Status |
|------|--------|
| `staging:revision:check` | API at HEAD; FE parity after deploy |
| `staging:outrider:scheduler:verify` | Green (wake-aware civilization feed) |
| `staging:feed:performance` | Median ~2.6s for-you warm (5/5 samples 200) |
| Backend unit tests | 361/361 |
| `staging:rewards:verify` | Green at `c389984` |
| Isolated Playwright CI (`c389984`) | **Failed:** `release-readiness.spec.ts` strict-mode collision — Discover rail shared copy “Live desktop preview” with Profile Studio → **fixed** by scoping studio locator + renaming rail kicker |
| Feed warm median | ~2.6s (target ≤2s) — batched public-feed auth + skip `countDocuments` on for-you in progress |

## Buyer-demo ready

- Zodiac + Independent onboarding, faction lock, live earn→equip (`STAGING-BUYER-DEMONSTRATION.md`)
- Faction civilization depth: objectives, achievements, recruitment, AI mirrors, contribution history
- Outrider deterministic scheduler + civilization feed bridge
- Testnet tips (no financial activation); participation/referral/tips separation (glossary strip)

## Remaining polish (estimate ~18–40h)

| Area | Gap | Effort |
|------|-----|--------|
| UX | Discover empty-state/demo consistency (UX-001), mobile nav parity (UX-002), touch targets (UX-020) | M |
| Performance | Feed ~2.5s warm still high; DB indexes / projection trim / CDN for media | M |
| Content | Staging video density; optional Cloudinary for uploads | S–M |
| DM / social | Typing, presence | M · **bond cards + notification chrome shipped** (`VISUAL-AUDIT-2026-12-18.md`) |
| Creative | Drips & Memories | P0 on staging (`VITE_DRIPS_MEMORIES_ENABLED`) · canonical `DRIPS-AND-MEMORIES-SPEC.md` |
| Age verification | Provider unavailable; restricted media path | L (provider) |
| Referral | Attribution only; no payout activation (by policy) | — |
| Production | **Out of scope** for staging package | — |

## Structural blocker

Render **free-tier hibernate** causes transient 503 on faction/feed routes between long gate steps. Mitigation: `staging-api-wake.js`, client retries, spaced automation—not security or rate-limit weakening.

## Regression bundle (operator)

```bash
npm run staging:revision:check
npm run staging:onboarding:verify
npm run staging:live-reward:verify
npm run staging:rewards:verify
npm run staging:progression:verify
npm run staging:memory:verify
npm run staging:integrity:verify
npm run staging:feed:performance
```