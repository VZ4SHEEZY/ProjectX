# Phase 5 epics (5a–5g) — buyer demo vs public V1

**Buyer-demo readiness:** Staging can demonstrate identity, social loop, testnet tipping, progression presentation, civilization standings preview, moderation trust narrative, and owner admin — **without** mainnet money, wars combat, referrals payouts, or production Atlas recovery.

**Public V1 launch readiness:** Requires production Mongo/API recovery, legacy media provider reconciliation, progression worker rollout per `release-3e`, WCAG pass, and legal/compliance review — **not** implied by staging demo alone.

| Epic | Purpose | Existing functionality | Remaining implementation | Dependencies | Est. hours | Completion criteria | Status |
|------|---------|------------------------|---------------------------|--------------|------------|---------------------|--------|
| **5a Civilization standings** | Honest faction ranking for buyer “civilization” story without fake wars | Progression faction projections; faction directory/pages; `GET /api/factions/civilization/standings`; Factions UI block | Optional git-SHA meta align on Vercel (feature parity checked via bundle probe) | Phase 3 progression seeds | 24–32 | Standings visible on hosted staging; civilization API + FE bundle; hosted e2e passes | **Shipped** (staging verified) |
| **5b War season scaffold** | Blueprint Tier 4 entry — season rules before combat | `FactionWarSeason` model; `GET /api/factions/civilization/season`; QA `war-season-demo`; non-combat preview | Weekly scoring rules doc; point capture from eligible activity (still no PvP); season calendar | 5a, progression policy sign-off | 40–60 | Season API returns persisted doc; combat remains false; tests + staging seed | **Shipped** (preview); scoring rules next |
| **5c Referral economy** | Blueprint Tier 3 — affiliate tiers without duplicating tip ledger | `docs/MONETIZATION-AND-REWARDS.md` boundaries; TipRouter tips only | Codes, attribution, tier tables, read-only affiliate dashboard; **no** on-chain multi-level payouts in demo | 5b optional; creator mode stable | 60–80 | Staging shows referral link + tier progress; no mainnet withdrawals | **Planned** |
| **5d NFT (testnet)** | Blueprint Tier 5 — collectibles on Base | Wallet connect; TipRouter pattern | Thirdweb testnet mint + profile display; marketplace stub | 5c optional; legal review | 80–120 | One testnet mint demo on staging | **Planned** |
| **5e GPS / territory** | Blueprint Tier 6 — location fiction | None shipped | Check-in model, map UI teaser, honest “not live” gates; no production location DB | Mobile UX, privacy review | 80–100 | Staging map page with mock/overture only | **Planned** |
| **5f Autonomous AI participation** | Blueprint Tier 7 — agents + Beaux narrative | `/api/ai` caption/bio; Outrider observer routes (flag-gated); AI financial deny | Creator agent personas; bounded auto-replies; **no** financial automation | `ANTHROPIC_API_KEY`; Outrider Phase 2 | 120–160 | Staging observer demo script; agents read-only on feed | **Planned** |
| **5g Production progression rollout** | Live worker + awards (not demo seeds) | Shadow ledger; staging `staging_demonstration` only | `release-3e/CONTROLLED-ROLLOUT.md` gates; workers off on staging | Atlas prod recovery; ops | 60–120 ops | Approved canary; not part of buyer-demo blocker | **Planned** |

## Cross-cutting systems (where they land)

| System | Fits epics | Existing | Remaining |
|--------|------------|----------|-----------|
| **Rewards economy** (non-tip) | 5c primary; intersects 3D progression | Progression ≠ payments; referral **not** coded | Referral tiers; cosmetic unlock application (V2); no second payment ledger |
| **Autonomous AI participation** | 5f; teaser in 5a copy | Outrider seed; `OUTRIDER_RUNTIME_ENABLED=false` | Runtime ticks at scale; Glass publish; Beaux broadcasts |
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
| 6–7 | 5c referral **or** 5d NFT pilot (one deep) | Yes — pick one |
| 8–10 | 5f Outrider observer polish + 5b season rules | Yes — partial 5f |

Epics **5e GPS** and **5g production rollout** remain **post-demo** unless promoted by owner.