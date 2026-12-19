# Rewards economy & customization — spec audit (2026-12-17)

**Authority:** `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md`, `docs/REWARDS-ECONOMY-AUDIT.md`, `docs/MONETIZATION-AND-REWARDS.md`, `utils/progressionUnlockCatalog.ts`, `backend/progression/product/config.js`.  
**No duplicate ledgers.** Tips → `Tip` + audit chain; participation → progression outbox; referrals → separate future payout policy.

## Implemented (buyer-demo / staging)

| Area | Spec intent | Shipped surface |
|------|-------------|-----------------|
| Participation progression | Non-monetary levels & unlocks from legitimate activity | Outbox on create/engage/follow/tip-final; `GET /api/progression/me/participation`; `ParticipationLedgerPanel` |
| Profile cosmetics | Earned badges, accent, spotlight, aura | `ProfileLayout.progressionCosmetics` + `authorizeProgressionCosmetics`; **Profile Studio → REWARDS** tab (`ThemeEditor`) |
| Drips & Memories (P0) | Content-stable abstract media shell; future drip styles tie to **same** progression + separate purchase entitlements | Staging flag `VITE_DRIPS_MEMORIES_ENABLED`; spec `docs/DRIPS-AND-MEMORIES-SPEC.md` — **no purchases activated** |
| Faction contribution | Separate from personal level | `ProgressionPanel` faction block; faction pages; collective objectives; member contribution + per-objective viewer rank (`b863f10`) |
| War season (non-combat) | Faction competition without combat | Calendar, standings, agent contribution weight 0.15 preview |
| Creator tips | USDC testnet | TipRouter staging; separate from participation |
| Referrals | Attribution & tiers | `?ref=` signup; read-only tiers; **payouts disabled** |
| AI / Outrider | Mirror civilization activity | Scheduler ticks, founding leaders, Glass proposals, civilization feed |
| Onboarding → participation | First activity queues signals | Post/create enqueues `creation.published`; ledger + Studio hints |

## Missing or intentionally gated

| Area | Status | Notes |
|------|--------|-------|
| Live progression worker on staging | **On (API shadow worker)** | `npm run staging:progression:enable`; see `docs/STAGING-LIVE-PROGRESSION.md` — product env no longer forces `PROGRESSION_OPERATIONS_ENABLED=false` |
| Referral payouts | **Not started** | Blueprint Tier 3 — no second financial ledger |
| NFT / GPS territory | **Deferred** | Epics 5d/5e archived or weight 0 |
| Production progression rollout | **V2** | Shadow engine proven; operator enables per rollout doc |
| Paid inference for agents | **Forbidden** | Deterministic staging only |

## Highest-priority gaps (this package)

1. ~~**Close the loop for new accounts**~~ — shipped `983e62a`: ledger + Studio REWARDS + hosted `e2e/hosted-staging-first-participation.spec.ts`.
2. ~~**Recognition path**~~ — `recognition` on `GET /api/progression/me/participation`; collective note in ledger UI.
3. ~~**Hosted regression**~~ — `npm run staging:rewards:verify` + gate `staging_rewards`.
4. ~~**Outrider ops**~~ — `staging:runtime:verify`, `staging:outrider:scheduler:verify` (retry-aware feed check).
5. **Inventory maintenance** — keep `docs/REWARDS-ECONOMY-MATRIX.md` safeguards; this doc is the customization + Studio slice.

### Still gated (no duplicate systems)

- Regression: `npm run staging:live-reward:verify` (hosted earn → equip, no `staging_demonstration`).
- Referral payouts, NFT/GPS, production progression rollout — unchanged.

## Profile Studio (canonical)

- **Component:** `ThemeEditor.tsx` (`data-testid` `profile-v2-studio` via shell / `theme-editor-rewards`).
- **Persistence:** `PUT /api/profiles/me` layout.theme, `factionStarterTheme`, `progressionCosmetics`.
- **Not a separate economy:** locked options use `PROGRESSION_UNLOCK_CATALOG`; server strips unauthorized cosmetics on save.