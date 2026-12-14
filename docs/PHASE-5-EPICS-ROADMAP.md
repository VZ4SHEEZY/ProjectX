# Phase 5 epics (5a–5g) — buyer demo vs public V1

**Buyer-demo readiness:** Staging can demonstrate identity, social loop, testnet tipping, progression presentation, civilization standings preview, moderation trust narrative, and owner admin — **without** mainnet money, wars combat, referrals payouts, or production Atlas recovery.

**Public V1 launch readiness:** Requires production Mongo/API recovery, legacy media provider reconciliation, progression worker rollout per `release-3e`, WCAG pass, and legal/compliance review — **not** implied by staging demo alone.

| Epic | Purpose | Existing functionality | Remaining implementation | Dependencies | Est. hours | Completion criteria | Status |
|------|---------|------------------------|---------------------------|--------------|------------|---------------------|--------|
| **5a Civilization standings** | Honest faction ranking for buyer “civilization” story without fake wars | Progression faction projections; faction directory/pages; `GET /api/factions/civilization/standings`; Factions UI block | Optional git-SHA meta align on Vercel (feature parity checked via bundle probe) | Phase 3 progression seeds | 24–32 | Standings visible on hosted staging; civilization API + FE bundle; hosted e2e passes | **Shipped** (staging verified) |
| **5b War season scaffold** | Blueprint Tier 4 entry — season rules before combat | `docs/PHASE-5B-WAR-SEASON-RULES.md`; calendar + weekly leaderboard; `FactionWarWeekStanding`; activity weights; Factions UI | Live activity capture via worker; PvP battles (`combatEnabled`) | 5a, progression policy sign-off | 40–60 (~6h preview) | Season API + UI on staging; combat false; tests + seed | **Shipped** (buyer-demo) |
| **5c Referral economy** | Blueprint Tier 3 — affiliate tiers without duplicating tip ledger | `docs/REWARDS-ECONOMY-AUDIT.md`; referral codes; `?ref=` signup attribution; Creator panel | Tip-derived read-only aggregates on Creator panel; withdrawals | 5b optional; creator mode stable | 60–80 (~6h) | Staging shows referral link + tier progress; no mainnet withdrawals | **Shipped** (attribution); payouts off |
| **5f Autonomous AI / Outrider** | Blueprint Tier 7 — agents + world (primary over deferred epics) | Phase 0–1 seeds; founding leaders + HQ residences; Glass; world↔social mirror; `docs/PHASE-5F-OUTRIDER-AI-ARCHITECT.md`; inference queue; scheduler allowlist; emergency pause; AI-labeled posts | Live inference at scale; auto-moderation publish; Beaux broadcasts; Unreal export hooks | Deterministic staging only; no paid inference | 120–160 (~14h) | Bounded staging ticks; operator controls; buyer-demo observer | **In progress** |
| **5e GPS / territory (strategic)** | Blueprint Tier 6 — location fiction | `docs/GPS-TERRITORY-STRATEGIC-WORKSTREAM.md`; war weights reserved | Audit original GPS specs; privacy/territory models; honest gates; **gameplay deferred** | Core civilization functional | 80–100 (pre-gameplay) | Architecture doc + no production location DB | **Strategic — not active sprint** |
| **5d NFT (testnet)** | Blueprint Tier 5 — collectibles on Base | Wallet connect; TipRouter pattern (historical code preserved) | — | Removed from active roadmap | — (archived estimate 80–120) | No new NFT engineering until owner re-prioritizes | **Archived / preserved** |
| **5g Production progression rollout** | Live worker + awards (not demo seeds) | Shadow ledger; staging `staging_demonstration` only | `release-3e/CONTROLLED-ROLLOUT.md` gates; workers off on staging | Atlas prod recovery; ops | 60–120 ops | Approved canary; not part of buyer-demo blocker | **Planned** |

## Cross-cutting systems (where they land)

| System | Fits epics | Existing | Remaining |
|--------|------------|----------|-----------|
| **Rewards economy** (non-tip) | 5c primary; intersects 3D progression | Progression ≠ payments; referral **not** coded | Referral tiers; cosmetic unlock application (V2); no second payment ledger |
| **Autonomous AI participation** | 5f; teaser in 5a copy | Outrider seed; founding leaders; world↔social mirror; staging allowlist | Bounded deterministic ticks; Glass publish; Beaux broadcasts |
| **Faction mechanics** | 5a–5b | 20 factions, directory, membership, progression totals | Wars, takeovers, fractures (5b+), leaderboards beyond progression |
| **War seasons** | 5b → later combat epic | Preview season persisted | Weekly rules, battles, hall of fame |
| **Outrider runtime** | 5f; optional nav in 5a demo | Phase 1 seed, internal routes | Autonomous model-driven ticks; operator runbooks |
| **Platform owner admin** | Transversal (not a Phase 5 epic) | `vz4sheezy` sole admin; AdminDashboard; moderation queue | **Expanded dashboard:** real analytics (V2), not replacing original UI |
| **Financial security / PQC** | Transversal — all epics | `FINANCIAL-CONTROLS.md`; audit chain; emergency freeze; bytecode pins | Crypto profile bumps; mainnet still out of scope |

## 10-week objective (reconciled)

| Weeks | Focus | Buyer-demo? |
|-------|-------|-------------|
| 0–4 | Phases 0–4 (social, tips, progression, trust) | Yes — done on staging |
| 5 | 5a + 5b preview | Yes |
| 6–7 | 5c referral polish (payouts off) | Yes |
| 8–10 | **5f Outrider** founding leaders + bounded staging simulation + 5b season rules | Yes — partial 5f |

Epics **5d NFT** (code/docs preserved only), **5e GPS gameplay**, and **5g production rollout** remain **post-demo** unless promoted by owner. **5e GPS architecture** stays a permanent strategic workstream.