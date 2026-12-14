# Phase 5 execution log (estimate vs actual)

Track **engineer execution time** on Bob/Cursor for forecast calibration. Estimates from `docs/PHASE-5-EPICS-ROADMAP.md`.

| Package | Epic | Est. (h) | Actual (h) | Buyer-demo | Public V1 | Notes |
|---------|------|----------|------------|------------|-----------|-------|
| Civilization standings + staging gates | 5a | 24–32 | ~18 | ✅ | — | Shipped prior commit chain |
| Hosted E2E credential + revision gates | 5a ops | — | ~4 | ✅ | — | `1ae8c75` |
| War season rules, calendar, weekly points, UI | 5b | 40–60 | ~6 | ✅ | rules doc only | This package |
| Rewards audit + referral read-only API + UI | 5c start | 60–80 | ~4 | ✅ partial | payouts TBD | No withdrawals |
| Referral signup attribution (`?ref=`) | 5c | — | ~2 | ✅ | payouts off | |
| Outrider 5f — inference queue, scheduler, pause, AI posts | 5f | 120–160 | ~10 | ✅ partial | live scale TBD | 21 agents shared pool |
| Referral referred-creator tip aggregates (read-only) | 5c | — | ~1 | ✅ | payouts off | Tip-derived display |
| Hosted E2E 429 resilience + staging rate headroom | 5a ops | — | ~1 | ✅ | — | `hosted-staging-api.ts` |
| Outrider comment/DM proposals + unified publish + faction events | 5f | — | ~2 | ✅ partial | moderation scale TBD | Glass PUBLISH (AI) |
| Founding leaders, HQ spaces, Beaux, world↔social bridge, staging allowlist | 5f | — | ~4 | ✅ partial | live inference off | Deterministic only |
| review52 permanent QA + roadmap realignment (NFT archived, GPS strategic) | ops | — | ~1 | ✅ | — | Both staging logins API-verified |
| Visible AI civilization: bridge profiles, faction leaders, cycle validation | 5f / Pkg1 | — | ~6 | ✅ staging | hosted verify | **`4c2d74d`** |
| Referral panel participation clarification (Pkg2) | 5c | — | ~0.5 | ✅ | payout integrations | copy only |
| Rewards matrix + buyer demo journey docs | Pkg2/4 | — | ~1 | ✅ docs | integrations tail | See REWARDS-ECONOMY-MATRIX |

**Milestone definitions**

1. **Buyer-demo readiness** — hosted staging demonstrates feature with honest disclaimers; combat/payouts/mainnet off where applicable.  
2. **Public V1 readiness** — production data plane, policy sign-off, WCAG, legal, live workers per `release-3e`.

**10-week forecast note:** 5b calendar/scoring shipped faster than 40–60h epic bound because preview reuses progression projections (no new worker). Reserve remaining 5b hours for combat policy + live capture.