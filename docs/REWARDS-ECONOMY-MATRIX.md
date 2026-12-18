# Rewards economy — implemented vs missing (Package 2)

**Date:** 2026-12-14  
**Sources:** `docs/MONETIZATION-AND-REWARDS.md`, `docs/REWARDS-ECONOMY-AUDIT.md`, blueprint tiers, shipped code.

## Matrix

| Capability | User-facing purpose | Implemented | Missing / gated | Notes |
|------------|---------------------|-------------|-----------------|-------|
| Testnet USDC tips | Creator monetization | ✅ TipRouter, intents, audit chain | Mainnet, payouts execution | Staging only |
| Tip → progression bridge | Legitimate activity signal | ✅ Shadow outbox + staging API worker | Production rollout | Enable via `staging:progression:enable` on staging |
| Personal progression display | Level/unlocks presentation | ✅ Profile + demo checkpoints | Production rollout | Epic 5g |
| Faction progression totals | Civilization contribution | ✅ Projections + faction pages | Live capture at scale | War weights partial |
| War season (non-combat) | Weekly faction competition | ✅ Calendar, points, UI | Combat, territory check-in | `combatEnabled: false` |
| Referral codes + `?ref=` | Affiliate attribution | ✅ Signup counters | Payouts, treasury share | Read-only tips on creator panel |
| Referral tier narrative | Spark→Sovereign table | ✅ Creator UI copy | On-chain settlement | No second ledger |
| Participation badges / unlocks | Civilization rewards | ✅ Policy + **live staging worker** + ledger UI + Studio REWARDS | Production rollout | `staging:live-reward:verify` hosted earn→equip |
| AI participation narrative | Outrider → social | ✅ Glass, publish, labels | Auto-publish at scale | Deterministic staging |
| Faction agent contributions | AI ↔ faction score | ✅ World events + war-week weight 0.15 | Live worker at scale | Deduped by `canonicalRef` |
| NFT collectibles | Tier 5 | Code preserved | Active roadmap | **Archived** |
| GPS territory points | Tier 6 | Rules reserved (weight 0) | Gameplay | **Strategic defer** |

## Safeguards (must stay on)

- No autonomous financial execution; `FINANCIAL-CONTROLS` + emergency freeze.
- Referral payouts and combat disabled until explicit authorization.
- Progression remains non-monetary; tips do not mirror as wallet balances.
- AI agents cannot execute payments.

## Next engineering (Package 2 tail)

1. ~~Surface participation unlock explanations on Profile V2~~ — `ProgressionPanel` participation-unlocks block.
2. ~~Wire `faction.agent_contribution` into war-week preview weights~~ — `factionWarSeasonScoring` + deduped aggregator.
3. ~~Document referral vs participation in Creator Studio~~ — ReferralAffiliatePanel copy.
4. Diplomacy presentation + faction AI activity histories — shipped on faction detail API/UI.