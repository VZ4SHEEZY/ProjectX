# Phase 5 — V2 epics (audit + execution)

**Status:** In progress — civilization standings preview shipped first; wars/referrals/NFT/GPS/agents sequenced below.  
**Constraint:** Preserve blueprint vision and existing code paths; extend do not replace.

## Pre-Phase-5 diligence (2026-12-13)

| Task | Result |
|------|--------|
| Production backup metadata inventory | ✅ Loopback mirror of `cyberdope-production-20261211T1626Z`: 12 posts, 27 users exported; offline inventory **0** risk flags (`deployment/audits/media-exposure-production-backup-20261211-summary.json`). No live Atlas access. |
| Staging rogue admin `gate6y_muf8c4cv` | See `docs/PLATFORM-OWNER-ADMIN.md` § incident — pre-hardening `isAdmin` / `platform_owner` on staging disposable account; revoked by owner bootstrap. |
| QA/bootstrap on production | ✅ `POST /api/qa/*` → **404** on production API; `server.js` mounts QA only when `QA_E2E_ENABLED=true` **and** `NODE_ENV !== 'production'`; bootstrap service returns `STAGING_BOOTSTRAP_FORBIDDEN_ON_PRODUCTION`. |
| Browser wallet UI | Tracked in `docs/OPERATOR-BROWSER-WALLET-CHECKLIST.md` (operator, non-blocking). |

## Domain audit (existing implementations)

### 1. Rewards economy and incentives

| Asset | Status |
|-------|--------|
| `docs/MONETIZATION-AND-REWARDS.md` | Boundaries: tips ≠ progression; referrals V2 |
| TipRouter + staging E2E | ✅ Staging validated |
| Referral tiers (Spark→Sovereign) | ❌ Not implemented — blueprint Tier 3 |
| Progression credit from payments | ❌ Explicitly blocked in policies/tests |

**Next:** Referral code schema + read-only affiliate dashboard stub (V2 epic 2).

### 2. Autonomous AI entities

| Asset | Status |
|-------|--------|
| `/api/ai` caption/bio (Anthropic) | ⚠️ Key-gated |
| Beaux / creator agents / broadcasts | ❌ Blueprint Tier 7 |
| Outrider Phase 1 | 🧪 Staging observer only |

**Next:** Harden AI financial deny (done); agent economy remains V2.

### 3. Civilization and faction progression

| Asset | Status |
|-------|--------|
| Progression shadow ledger + projections | ✅ |
| Staging demo seeds | ✅ `staging-demo-v1` |
| Faction pages + directory | ✅ Release B |
| **Public civilization standings** | ✅ `GET /api/factions/civilization/standings` + UI (Phase 5 start) |
| Wars / takeovers / fractures | ❌ Blueprint Tier 4 |

**Next:** Weekly point rules + combat gates (season document persisted — `FactionWarSeason`, `POST /api/qa/war-season-demo`).

### 4. Outrider

| Asset | Status |
|-------|--------|
| Isolated collections + seed | ✅ |
| `/api/internal/outrider` | Staging/dev when flags on |
| `OUTRIDER_RUNTIME_ENABLED` | false on staging manifest |
| The Glass publish | 🔨 Proposals only |

**Next:** Operator snapshot demo script only; no production runtime.

### 5. Platform owner admin

| Asset | Status |
|-------|--------|
| `PLATFORM_OWNER_USER_ID` | ✅ vz4sheezy sole full admin |
| AdminDashboard + moderation | ✅ Original UI |
| Tests + hosted admin e2e | ✅ |

**Next:** Ops only — credential rotation on staging.

### 6. Financial security / post-quantum readiness

| Asset | Status |
|-------|--------|
| `docs/security/FINANCIAL-CONTROLS.md` | ✅ |
| Audit chain + emergency freeze | ✅ |
| Code hash pins | ✅ Staging TipRouter |

**Next:** Document migration profile bumps; no mainnet.

### 7. Public V1 launch readiness

| Area | Staging | Production |
|------|---------|------------|
| Social + identity demo | ✅ | ⚠️ Mongo/API recovery separate ops |
| Testnet monetization story | ✅ | ❌ By design |
| Trust data room | ✅ Phase 4 docs | N/A |
| Media legacy exposure | 0 flags on backup snapshot | Provider reconcile before restricted launch |

## Epic sequence (original blueprint order)

| Epic | Effort (eng) | Depends on | Priority |
|------|----------------|------------|----------|
| **5a Civilization standings + war preview** | 1 week | Progression seeds | **Now** (started) |
| **5b Faction war season (rules, no PvP yet)** | 2–3 weeks | 5a, progression policy sign-off | P1 |
| **5c Referral system** | 2 weeks | Creator mode stable | P2 |
| **5d NFT mint (Thirdweb testnet)** | 3–4 weeks | Wallet + legal review | P3 |
| **5e GPS check-ins** | 3–4 weeks | Mobile permissions UX | P3 |
| **5f Full AI agents** | 4–6 weeks | Outrider Phase 2+ | P4 |
| **5g Production progression rollout** | 2–4 weeks ops | `release-3e/CONTROLLED-ROLLOUT.md` | Post-buyer-demo |

### 10-week buyer-demo objective (reconciled)

| Week block | Deliverable | Status |
|------------|-------------|--------|
| 0 | Staging demo + Web3 tip | ✅ |
| 1–2 | Core polish + monetization panel | ✅ Phases 1–2 |
| 3 | Progression + Outrider seed | ✅ Phase 3 |
| 4 | Trust / moderation data room | ✅ Phase 4 |
| 5 | Civilization standings + war **preview** UI/API | 🚧 Phase 5a |
| 6–7 | War season scaffolding + faction leaderboard honesty | Planned |
| 8–10 | Referral **or** NFT pilot (one epic only for demo depth) | Planned |

## Shipped in Phase 5a (this package)

- `backend/services/factionCivilizationStandings.js`
- `GET /api/factions/civilization/standings`
- Factions directory UI: `faction-civilization-standings`
- Offline production-backup media inventory pipeline + summary artifact
- `backend/tests/faction-civilization-standings.test.js`, `qa-production-isolation.test.js`, `media-exposure-inventory-offline.test.js`