# Buyer-demo baseline (frozen for owner acceptance)

**Effective:** 2026-12-19 · **Branch:** `discover-direct` · **Tag intent:** `buyer-demo-2026-12-19` (operator may create when OAT signed)

## Pinned revisions

| Surface | Git SHA | URL |
|---------|---------|-----|
| **Frontend (canonical)** | `4dcf2bb609084f1d7f289ef7deb4c22d28c391a0` | https://cyberdope-staging.vercel.app |
| **API (feature)** | `e24a4f923be0bd76803a45bccc6fc5d15e9c6c57` | https://cyberdope-api-staging.onrender.com |
| **Docs / gates pack** | `discover-direct` HEAD (push + CI after each gates change) | Repo; **FE stays `4dcf2bb`** for OAT |
| **Buyer-demo product SHA** | `4dcf2bb` | Same as staged FE above |

FE matches `4dcf2bb`; API carries Discover curation + drip catalog (no FE change required for OAT). Redeploy API only when `backend/` changes on a promoted SHA.

## CI (GitHub Actions)

| SHA | Result | Run |
|-----|--------|-----|
| **`95b3d23`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50475901919 |
| **`4dcf2bb`** | **success** | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50467430916 |
| `f0ad2b0` | success | https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50465837364 |

## Regression bundle (must be green before owner demos)

```bash
npm run staging:revision:check      # wake-aware; ok: true
npm run staging:rewards:verify      # onboarding + restart + Outrider + participation
npm run staging:demo:additive       # non-destructive demo media upsert
```

**Last full green `staging:rewards:verify`:** 2026-12-20 (all four steps ok) with staging FE **`4dcf2bb`** / API **`e24a4f9`**.

**`staging:revision:check` (2026-12-20):** `ok: true`, `feFeatureOk` / `apiFeatureOk` / `apiStandingsOk` true; FE **`4dcf2bb`**, API **`e24a4f9`** (`feMatchesGitHead: false` expected until FE promote).

**After push:** pin staging API to this commit when `backend/` changes (relationship enum compatibility); keep FE at **`4dcf2bb`** for OAT unless owner requests promote.

Optional depth:

```bash
npm run staging:feed:performance
npm run staging:drip:performance
npm run staging:outrider:civilization:verify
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

## Drift policy (during OAT)

No major UI redesign or new epics until owner feedback. Allowed: P0 staging stability, gate flakes, copy/screenshot refresh, non-destructive demo seed.