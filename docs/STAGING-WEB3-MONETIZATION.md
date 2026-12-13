# Staging Web3 monetization runbook

**Targets:** Render `cyberdope-api-staging` (`srv-dahgb0vqj5pc73ajc9sg`), Vercel `cyberdope-staging.vercel.app`  
**Forbidden:** Production API, production MongoDB, mainnet, or committing secrets.

## 1. Deploy TipRouter (Base Sepolia)

Prerequisites (operator-only file, e.g. `~/.local/state/cybot/staging-credentials/base-sepolia-deploy.env`):

- `BASE_SEPOLIA_RPC_URL` — **dedicated HTTPS** endpoint (not `sepolia.base.org`)
- `TIP_ROUTER_PRIVATE_KEY` — disposable deployer with Base Sepolia ETH
- `TIP_ROUTER_TREASURY_ADDRESS` — separate test treasury
- `USDC_SEPOLIA_ADDRESS=0x036CbD53842c5426634e7929541eC2318f3dCF7e`

```bash
cd /home/cybot/cyberdope-direct
set -a && source ~/.local/state/cybot/staging-credentials/base-sepolia-deploy.env && set +a
npm run contracts:deploy:base-sepolia
```

Save JSON output: `contractAddress`, `runtimeCodeHash`.

## 2. Configure Render staging env

Set on **staging API only**:

| Variable | Value |
|----------|--------|
| `BASE_SEPOLIA_RPC_URL` | dedicated RPC |
| `TIP_ROUTER_CONTRACT_ADDRESS` | deploy output |
| `TIP_ROUTER_CODE_HASH` | deploy output `runtimeCodeHash` |
| `TIP_ROUTER_TREASURY_ADDRESS` | treasury |
| `USDC_SEPOLIA_ADDRESS` | official USDC |
| `TIP_WEBHOOK_SECRET` | long random |
| `PAYMENT_EXECUTION_ENABLED` | `true` |
| `PAYMENT_EMERGENCY_FREEZE` | `false` |

Optional limits: `PAYMENT_MAX_DAILY_INTENTS_PER_USER`, `PAYMENT_MAX_DAILY_USDC_UNITS_PER_USER`.

Redeploy staging API; verify:

```bash
curl -sS https://cyberdope-api-staging.onrender.com/api/tips/contract/status | jq .
```

Expect `configured: true`, `paymentExecutionEnabled: true`, `testnetOnly: true`.

## 3. Refresh demonstration content

```bash
curl -sS -X POST https://cyberdope-api-staging.onrender.com/api/qa/demo \
  -H "x-qa-e2e-secret: $QA_E2E_SECRET" -H 'Content-Type: application/json' \
  -d '{"preserveReviewUsername":"qa_review52_primary"}'
```

Expect `posts.total` 16 (10 videos + 6 images), 20 creators.

## 4. End-to-end testnet tip

1. Login staging (`docs/STAGING-LOGIN.md`).
2. Connect wallet on Base Sepolia; fund with test ETH + test USDC.
3. Open a demo creator profile → tip → confirm on-chain → receipt in Creator Studio / wallet history.

Automated: `EXTERNAL_E2E=1` + `BASE_SEPOLIA_SECRET_FILE` → `npm run test:e2e:external` (manual wallet file).

### Browser-wallet UI (operator-only)

CI and `npm run staging:web3:e2e` validate the **server path** (intent → chain tx → confirm → Mongo + earnings API). The **in-app** MetaMask confirm button on https://cyberdope-staging.vercel.app still requires an operator browser with:

- MetaMask (or compatible) on **Base Sepolia** (chain id `84532`)
- Test ETH for gas and test USDC (`0x036CbD53842c5426634e7929541eC2318f3dCF7e` on Sepolia)
- Wallet linked to the staging account (SIWE / connect flow on auth or tip modal)

**Creator Studio earnings UI** without Mongo attestation hacks: create the isolated QA creator via `POST /api/qa/earnings-creator` or `npm run staging:phase3:seed` (credentials written under `~/.local/state/cybot/staging-credentials/`, never git). Demo `demo_*` personas remain fictional and are not intended for password login.

This step does not block backend, CI, or progression work; document completion when the operator has walked the UI once.

## 5. Verification checklist

- [ ] `GET /api/tips/contract/status` healthy
- [ ] `GET /api/tips/audit/verify` (admin) `valid: true` after a tip
- [ ] Hosted smoke: `npm run test:e2e:hosted-staging`
- [ ] Hosted monetization smoke: `npx playwright test -c e2e/playwright.hosted-staging.config.ts e2e/hosted-staging-monetization.spec.ts`
- [ ] Production health unchanged; production `PAYMENT_EXECUTION_ENABLED` not enabled