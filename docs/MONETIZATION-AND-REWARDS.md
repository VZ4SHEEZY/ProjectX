# Monetization and rewards integration

**Scope:** CyberDope V1 testnet tipping (Base Sepolia USDC via TipRouter) and how it relates to progression, referrals, and future rewards — **without duplicating ledgers**.

## Payment source of truth

| Store | Role | Mutability |
|-------|------|------------|
| `Tip` collection | Canonical payment intents and confirmed testnet tips | Updated until finality (`pending` → `confirmed` / `failed`) |
| `FinancialAuditEntry` | Tamper-evident append-only audit trail for payment events | Append-only; hash-chained |
| Progression outbox (`economy.support.final`) | Gamification / contribution signals after tip confirmation | Separate pipeline; not a bank ledger |

Confirmed tips enqueue **one** progression event referencing the on-chain transaction hash. Progression workers on staging remain **disabled** (`PROGRESSION_OPERATIONS_ENABLED=false`); production rollout is V2.

## TipRouter (Release C)

- Chain: **Base Sepolia** (84532) only while `PAYMENT_EXECUTION_ENABLED=true` on an approved environment.
- Token: Circle official USDC `0x036CbD53842c5426634e7929541eC2318f3dCF7e`.
- Split: 80% creator / 20% platform treasury (on-chain).
- Backend verifies runtime bytecode against `TIP_ROUTER_CODE_HASH` before execution (crypto-agility hook: rotate hash + contract address together).

## Rewards / referrals (blueprint)

See **`docs/REWARDS-ECONOMY-AUDIT.md`** for the full separation between participation rewards, progression, faction war points, tips, referrals, AI, and collectibles.

**Phase 5c (staging):** `GET /api/referrals/me`, `GET /api/referrals/tiers` — read-only tier presentation and referral codes; **`payoutsEnabled: false`**; no second financial ledger.

Blueprint Tier 3 (referral tiers, multi-level rewards) payout logic remains **not implemented**. Documented intent:

- **Referral economics** will accrue from verifiable payment events (confirmed tips, later subscriptions), not from synthetic feed metrics.
- **Do not** mirror tip amounts into a second financial collection; use `Tip` + `FinancialAuditEntry` for money, progression for reputation/unlocks.

## Creator surfaces

- `GET /api/creator/earnings` — aggregated confirmed tips for the authenticated creator (`CreatorDashboard`).
- `GET /api/tips/creator/:id` — receipt list (owner only).
- `GET /api/tips/user` — sender history (wallet dropdown `TipSenderHistory`).

## Staging demonstration

- Fictional demo creators (`isStagingDemo`) are **`isCreator: true`** so tip intents can target them once wallets are linked.
- Demo media does not imply financial activity; tip receipts are real on-chain only after operator enables testnet execution.

## V2 alignment

- Subscriptions / PPV on the same TipRouter rails.
- Referral tier payouts derived from `Tip` aggregates + policy engine.
- NFT marketplace and agent economies remain separate epics.