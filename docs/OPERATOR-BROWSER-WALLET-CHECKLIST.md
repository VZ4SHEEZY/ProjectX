# Browser-wallet verification (operator-only, non-blocking)

Tracked manually; **not** required for CI green. Staging testnet tips are validated via `npm run staging:web3:e2e` (server-side signer path).

| Step | Status | Notes |
|------|--------|-------|
| MetaMask on Base Sepolia with test USDC | ⏳ Operator | See `docs/STAGING-WEB3-MONETIZATION.md` |
| Open staging tip UI on a demo creator post | ⏳ Operator | https://cyberdope-staging.vercel.app |
| Confirm wallet address matches SIWE-bound wallet | ⏳ Operator | TipModal rejects mismatch |
| Submit 0.01 USDC tip; capture tx hash | ⏳ Operator | One green demo per buyer review |
| Verify creator earnings card updates (gross/fees/net) | ⏳ Operator | Creator Studio after confirmation |
| Re-run `GET /api/tips/audit/verify` as vz4sheezy | ⏳ Operator | Chain integrity report |

**Automation gap:** `e2e/hosted-staging-monetization.spec.ts` covers API/script path; in-browser MetaMask confirmation remains operator-led per Phase 3 docs.

**Last updated:** 2026-12-13