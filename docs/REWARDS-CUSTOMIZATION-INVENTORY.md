# Rewards economy & customization — spec audit (2026-12-17)

**Authority:** `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md`, `docs/REWARDS-ECONOMY-AUDIT.md`, `docs/MONETIZATION-AND-REWARDS.md`, `utils/progressionUnlockCatalog.ts`, `backend/progression/product/config.js`.  
**No duplicate ledgers.** Tips → `Tip` + audit chain; participation → progression outbox; referrals → separate future payout policy.

## Implemented (buyer-demo / staging)

| Area | Spec intent | Shipped surface |
|------|-------------|-----------------|
| Participation progression | Non-monetary levels & unlocks from legitimate activity | Outbox on create/engage/follow/tip-final; `GET /api/progression/me/participation`; `ParticipationLedgerPanel` |
| Profile cosmetics | Earned badges, accent, spotlight, aura | `ProfileLayout.progressionCosmetics` + `authorizeProgressionCosmetics`; **Profile Studio → REWARDS** tab (`ThemeEditor`) |
| Faction contribution | Separate from personal level | `ProgressionPanel` faction block; faction pages; collective objectives |
| War season (non-combat) | Faction competition without combat | Calendar, standings, agent contribution weight 0.15 preview |
| Creator tips | USDC testnet | TipRouter staging; separate from participation |
| Referrals | Attribution & tiers | `?ref=` signup; read-only tiers; **payouts disabled** |
| AI / Outrider | Mirror civilization activity | Scheduler ticks, founding leaders, Glass proposals, civilization feed |
| Onboarding → participation | First activity queues signals | Post/create enqueues `creation.published`; ledger + Studio hints |

## Missing or intentionally gated

| Area | Status | Notes |
|------|--------|-------|
| Live progression worker on staging | **Gated** | `PROGRESSION_OPERATIONS_ENABLED=false` — ledger shows **queued** signals; L1 cosmetics need projection/worker or demo seed |
| Referral payouts | **Not started** | Blueprint Tier 3 — no second financial ledger |
| NFT / GPS territory | **Deferred** | Epics 5d/5e archived or weight 0 |
| Production progression rollout | **V2** | Shadow engine proven; operator enables per rollout doc |
| Paid inference for agents | **Forbidden** | Deterministic staging only |

## Highest-priority gaps (this package)

1. **Close the loop for new accounts** — first post/engage visible in participation ledger; Studio REWARDS shows next unlock + locked catalog (not forgeable).
2. **Recognition path** — ledger `recognition` block ties queued signals to **Signal Mark (L1)** without inventing a parallel currency.
3. **Hosted regression** — disposable account earns first queued signal; Profile Studio rewards tab reachable.
4. **Outrider ops** — sustained scheduler / civilization feed verification scripts (staging-only, non-destructive).
5. **Inventory maintenance** — keep `docs/REWARDS-ECONOMY-MATRIX.md` safeguards; this doc is the customization + Studio slice.

## Profile Studio (canonical)

- **Component:** `ThemeEditor.tsx` (`data-testid` `profile-v2-studio` via shell / `theme-editor-rewards`).
- **Persistence:** `PUT /api/profiles/me` layout.theme, `factionStarterTheme`, `progressionCosmetics`.
- **Not a separate economy:** locked options use `PROGRESSION_UNLOCK_CATALOG`; server strips unauthorized cosmetics on save.