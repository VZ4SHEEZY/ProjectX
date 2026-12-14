# CyberDope rewards economy audit (Phase 5c prep)

**Date:** 2026-12-14  
**Scope:** Original blueprint + shipped code — **no new financial ledgers**.

## Executive summary

CyberDope’s economy is **multi-layered**. Referral commissions (Blueprint Tier 3) are **one slice** of platform revenue sharing, not the whole “rewards” story. Progression, faction war seasons, tips, AI participation, and collectibles use **different stores and policies**.

## Layer map

| Layer | What users perceive | System of record | Money? | Phase |
|-------|---------------------|------------------|--------|-------|
| **User participation rewards** | Badges, unlocks, profile cosmetics from level-ups | Progression ledger / projections | No | 3D presentation; 5g live worker |
| **Progression & experience** | Levels, dimensions, faction totals | `ProgressionProjection`, outbox events | No | Shipped shadow; staging demo |
| **Faction contributions** | Faction feed, membership, civilization standings | Faction checkpoints + war week standings (5b) | No | 5a–5b shipped (non-combat) |
| **Creator monetization** | Tips, earnings dashboard | `Tip`, TipRouter, `FinancialAuditEntry` | Testnet USDC only | V1 staging |
| **Referral & affiliate commissions** | Spark→Sovereign tiers, % of **platform** cut | Future: aggregates from `Tip` — **not** implemented payouts | Planned (5c read-only demo) | 5c |
| **AI participation rewards** | Agent narrative, observer Glass, future auto-replies | Outrider signals + proposals → normal outbox | No direct $ | 5f (priority over NFT/GPS) |
| **Collectibles / NFT / territory** | Minted items, map points | Thirdweb / GPS models (future) | Separate epic | **5d archived**; **5e strategic** (gameplay deferred) |

## Hard boundaries (preserve)

1. **Tips:** `Tip` + audit chain only for payment state.  
2. **Progression:** Qualification via outbox; no mirror of USDC amounts as “wallet balance.”  
3. **War season (5b):** Season points from `progression_checkpoint` in preview; referral_commission weight **0**.  
4. **Referrals (blueprint):** Earners receive **10–30% of platform treasury share** (20% of tx), tiered — not a duplicate tip ledger.  
5. **AI:** `docs/security/FINANCIAL-CONTROLS.md` — agents cannot execute payments.

## Buyer-demo vs public V1

| Milestone | Rewards narrative |
|-----------|-------------------|
| **Buyer-demo** | Testnet tip receipt, progression demo banner, civilization + weekly season UI, referral **link + tier table** (no withdrawal) |
| **Public V1** | Production progression rollout, compliant referral payouts policy, mainnet decision separate |

## Implementation pointers

- `docs/MONETIZATION-AND-REWARDS.md` — tip ↔ progression bridge  
- `docs/PHASE-5B-WAR-SEASON-RULES.md` — war vs referral separation  
- `docs/PHASE-5-EPICS-ROADMAP.md` — epic hours and status  
- Referral code API (5c): attribution counters only on staging until policy sign-off
- **Matrix:** `docs/REWARDS-ECONOMY-MATRIX.md` (implemented vs missing, Package 2)