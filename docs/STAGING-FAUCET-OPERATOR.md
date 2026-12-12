# Staging testnet faucet (operator)

Disposable wallet **addresses** for this rotation live in  
`~/.local/state/cybot/staging-credentials/base-sepolia-staging-20261212.json` (`roles.*.address`).  
Private keys stay in `base-sepolia-deploy.env` (mode **600**, never commit or paste into chat).

Automated public faucets often block **brand-new** addresses (Alchemy eligibility) or require **reCAPTCHA** (Circle). Use one path below.

## Recommended: Coinbase CDP Faucets API (free)

1. Create a free account: https://portal.cdp.coinbase.com/
2. **API Keys** → Create key (Ed25519) → save ID + secret once.
3. Write `~/.local/state/cybot/staging-credentials/cdp-api.env`:

```bash
CDP_API_KEY_ID=your-key-id
CDP_API_KEY_SECRET=your-ed25519-secret
```

4. Request funds:

```bash
node backend/scripts/cdp-request-staging-faucet.js
```

Limits (rolling 24h): 0.1 ETH, 10 USDC per CDP user/address (see https://docs.cdp.coinbase.com/api-reference/v2/rest-api/faucets/request-funds-on-evm-test-networks).

Fund at minimum: **deployer** ETH (deploy gas), **tipper** ETH + USDC (tip + approve).

## Alternative: manual UI

| Asset | Faucet | Notes |
|-------|--------|--------|
| ETH | https://faucets.chain.link/ → Base Sepolia → Connect wallet → Continue | 0.5 ETH drip |
| ETH | https://www.alchemy.com/faucets/base-sepolia | 0.1 ETH / 24h; button disabled if wallet fails eligibility |
| USDC | https://faucet.circle.com/ | Select **Base**, enter address; reCAPTCHA in browser |

## After balances > 0

```bash
set -a && source ~/.local/state/cybot/staging-credentials/base-sepolia-deploy.env && set +a
npm run contracts:deploy:base-sepolia | tee ~/.local/state/cybot/staging-credentials/tiprouter-deploy-log.json
# Save deployment JSON fields contractAddress + runtimeCodeHash to tiprouter-deployment.json

node backend/scripts/verify-tiprouter-sepolia.js   # with TIP_ROUTER_* set from deploy output

PAYMENT_EXECUTION_ENABLED=false node backend/scripts/apply-render-staging-web3-env.js
# verify GET /api/tips/contract/status configured:true, execution false

PAYMENT_EXECUTION_ENABLED=true node backend/scripts/apply-render-staging-web3-env.js
npm run staging:web3:e2e
npm run staging:web3:status
```