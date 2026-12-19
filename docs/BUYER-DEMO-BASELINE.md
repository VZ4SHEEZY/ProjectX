# Buyer-demo baseline (frozen for owner acceptance)

**Effective:** 2026-12-19 · **Branch:** `discover-direct` · **Tag intent:** `buyer-demo-2026-12-19` (operator may create when OAT signed)

## Pinned revisions

| Surface | Git SHA | URL |
|---------|---------|-----|
| **Frontend (canonical)** | `4dcf2bb609084f1d7f289ef7deb4c22d28c391a0` | https://cyberdope-staging.vercel.app |
| **API (feature)** | `e24a4f923be0bd76803a45bccc6fc5d15e9c6c57` | https://cyberdope-api-staging.onrender.com |
| **Docs / gates pack** | `4dcf2bb` (same as FE) | This commit |

FE matches `4dcf2bb`; API carries Discover curation + drip catalog (no FE change required for OAT). Redeploy API only when `backend/` changes on a promoted SHA.

## CI (GitHub Actions)

| SHA | Result | Run |
|-----|--------|-----|
| **`4dcf2bb`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50467430916 |
| `f0ad2b0` | success | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50465837364 |

## Regression bundle (must be green before owner demos)

```bash
npm run staging:revision:check      # wake-aware; ok: true
npm run staging:rewards:verify      # onboarding + restart + Outrider + participation
npm run staging:demo:additive       # non-destructive demo media upsert
```

**Last full green `staging:rewards:verify`:** 2026-12-19 (~4.5 min, all four steps ok) at gate hardening **`4dcf2bb`**.

Optional depth:

```bash
npm run staging:feed:performance
npm run staging:drip:performance
npm run staging:outrider:civilization:verify
```

## Owner walkthrough

- **OAT matrix:** `docs/OWNER-ACCEPTANCE-TESTING-STAGING.md`
- **Drips quick list:** `docs/BUYER-DRIPS-OWNER-REVIEW.md`
- **Screenshots:** `docs/screenshots/drips-2026-12-18/`, `docs/screenshots/onboarding-journey/`

## Explicitly out of baseline

- Production deploys, `PAYMENT_EXECUTION_ENABLED`, paid LLM inference, NFT/marketplace, Memories expansion, Drip purchases.

## Drift policy (during OAT)

No major UI redesign or new epics until owner feedback. Allowed: P0 staging stability, gate flakes, copy/screenshot refresh, non-destructive demo seed.