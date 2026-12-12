# Financial controls (V1 foundation)

Permanent requirements mapped to CyberDope V1 testnet monetization. **Production mainnet and real-money flows are out of scope.**

## Crypto-agility

- Pin **contract address** and **runtime bytecode hash** (`TIP_ROUTER_CODE_HASH`); refusal to execute if RPC-reported code hash differs.
- Pin **USDC** to Circle Base Sepolia address; upgrades require env rotation + re-verification script (`backend/scripts/verify-tiprouter-sepolia.js`).
- Audit digest profile: `FINANCIAL_AUDIT_CRYPTO_PROFILE` (default `sha256-v1`) — bump when migrating hash algorithms for post-quantum readiness planning.

## Isolated wallet management

- Tips bind to the user’s **SIWE-verified** wallet (`externalWalletAddress` / `embeddedWalletAddress` / `walletAddress`).
- UI rejects wallet mismatch before `sendTip` (`TipModal`, `WalletConnect`).
- Deployer / treasury keys live only in operator secret stores; never in git or chat.

## Transaction limits

- Per-tip min/max in `TipService.parseUsdcAmount` (0.01 USDC – safety ceiling).
- Per-user daily limits via `PAYMENT_MAX_DAILY_INTENTS_PER_USER` and `PAYMENT_MAX_DAILY_USDC_UNITS_PER_USER` (`paymentPolicy.js`).

## AI financial permissions

- `/api/ai/*` routes run `assertAiRequestNonFinancial` — blocks payloads suggesting transfers, signing, keys, or TipRouter execution.
- AI cannot create tip intents or confirm transactions.

## Emergency controls

| Control | Env | Effect |
|---------|-----|--------|
| Execution gate | `PAYMENT_EXECUTION_ENABLED` | Must be `true` for intents/verify |
| Emergency freeze | `PAYMENT_EMERGENCY_FREEZE=true` | Blocks new intents immediately |
| Staging default | `deployment/staging/media-isolation.json` | Payments remain `false` until operator promotion |

## Tamper-evident audit logs

- `FinancialAuditEntry`: monotonic `sequence`, `prevDigest` → `entryDigest` chain, payload digests.
- Events: intent created / confirmed / failed.
- Admins: `GET /api/tips/audit/verify` returns chain integrity report.

## Production isolation

- Staging Render service must not inherit production MongoDB or mainnet RPC credentials.
- Enabling payments on staging does **not** modify production `cyberdope-api` or Atlas `cyberdope` database.