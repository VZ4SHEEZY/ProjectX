# Buyer-demo baseline (frozen for owner acceptance)

**Effective:** 2026-12-20 · **Branch:** `discover-direct` · **Gates checkpoint:** `2c17bd5`  
**Tag intent:** `buyer-demo-2026-12-19` (operator may create when OAT signed)

## Pinned revisions

| Surface | Git SHA | URL |
|---------|---------|-----|
| **Frontend (staging)** | `8e798245c54dfe181621b4345f33a3063f627a05` | https://cyberdope-staging.vercel.app |
| **Classic walkthrough** | `/feed` (unchanged behavior) | Same host |
| **Experience preview** | `/experience-preview/*` | Owner UX review (v2 chrome) |
| **API (staging)** | `2c17bd598fd0fac6bdeb26da3cbc8f8e3c35c376` | https://cyberdope-api-staging.onrender.com |
| **Repo / gates pack** | `2c17bd5` | Pushed; CI green |
| **Buyer-demo product FE** | `4dcf2bb` | Unchanged until experience overhaul FE promote |

API at `2c17bd5` includes Discover curation, drip backend, and Outrider bond legacy enum (`mentor_alliance`). Promote Vercel FE when experience overhaul packages land.

## CI (GitHub Actions)

| SHA | Result | Run |
|-----|--------|-----|
| **`2c17bd5`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50594606291 |
| **`95b3d23`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50475901919 |
| **`4dcf2bb`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50467430916 |

## Regression bundle (verified 2026-12-20 @ checkpoint `2c17bd5`)

```bash
npm run staging:revision:check      # ok: true; API matches 2c17bd5; FE 4dcf2bb
npm run staging:rewards:verify      # onboarding + restart + Outrider + participation — ok
npm run staging:demo:additive       # non-destructive demo media upsert — ok
npm run staging:integrity:verify    # ok, gaps []
npm run staging:outrider:civilization:verify
npm run staging:outrider:bonds:reconcile
```

**Last full green `staging:rewards:verify`:** 2026-12-20 after API deploy.

Optional depth:

```bash
npm run staging:feed:performance
npm run staging:drip:performance
```

## Owner walkthrough

- **OAT matrix:** `docs/OWNER-ACCEPTANCE-TESTING-STAGING.md`
- **Feedback capture:** `docs/OWNER-FEEDBACK-BACKLOG.md` (page / function / visual / usability / severity)
- **Drips quick list:** `docs/BUYER-DRIPS-OWNER-REVIEW.md`
- **Screenshots:** `docs/screenshots/drips-2026-12-18/`, `docs/screenshots/onboarding-journey/`

## Outrider bonds (legacy kinds)

- `OutriderAgentRelationship.kind` accepts **`mentor_alliance`** (legacy, non-destructive) plus canonical kinds.
- `npm run staging:outrider:bonds:reconcile` — additive upsert only; preserves existing memory refs.

## Explicitly out of baseline

- Production deploys, `PAYMENT_EXECUTION_ENABLED`, paid LLM inference, NFT/marketplace, Memories expansion, Drip purchases.

## Drift policy

Staging API/deploy pushes are routine. FE promote ties to packaged experience work. No production or financial activation without explicit promotion.

**Creative direction (canonical):** `docs/CYBERDOPE-CREATIVE-DIRECTION.md`