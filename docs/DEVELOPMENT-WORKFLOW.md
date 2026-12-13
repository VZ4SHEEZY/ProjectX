# CyberDope development and review workflow

This document is the standard path for local work, verification, preview, and promotion toward **hosted staging** (never production without explicit approval).

## Hosted environments (read-only verification)

| Tier | Frontend | API | Notes |
|------|----------|-----|--------|
| **Production** | https://project-x-sage-nine.vercel.app | https://cyberdope-api.onrender.com/api/health | Check `build-meta.json` on the frontend for git revision. Render free-tier APIs may cold-start slowly. |
| **Staging** | https://cyberdope-staging.vercel.app | https://cyberdope-api-staging.onrender.com/api/health | Staging API JSON includes `revision` and `environment: staging`. |
| **Loopback preview** | http://127.0.0.1:15173 | http://127.0.0.1:18081/api/health | Uses **recovered local clone** on `127.0.0.1:27028` from `cyberdope-dev` on `:27027`. That dataset is the **`cyberdope-acceptance` E2E/QA snapshot** (37 `qa_*` users). **Personal production accounts such as `vz4sheezy` are not in this archive.** Not production Atlas. |

### Verify deployed versions (no credentials)

```bash
curl -sS https://project-x-sage-nine.vercel.app/build-meta.json
curl -sS https://cyberdope-staging.vercel.app/build-meta.json
curl -sS https://cyberdope-api-staging.onrender.com/api/health
curl -sS -m 120 https://cyberdope-api.onrender.com/api/health
```

Inspect the staging/production main bundle only when needed (e.g. `index.*.js` on the deployed HTML) to confirm compiled `VITE_API_URL` targets.

## Local development

### Prerequisites

- Node **v24** (project standard)
- `npm install` at repo root; `npm install` in `backend/`
- **Never commit** `.env` or `backend/.env`

### Why login fails (common causes)

| Symptom | Cause | Fix |
|---------|--------|-----|
| Network error / timeout on login | Frontend default targeted **production** Render API while the service is asleep or unreachable | Use local stack (below) or set `VITE_API_URL` to **staging** API in root `.env` |
| `Invalid credentials` | Local backend uses **empty local Mongo** (`mongodb://localhost:27017/cyberdope`) | Point `backend/.env` `MONGODB_URI` at the Atlas database where your account exists (operator-supplied secret) |
| Works on website, not on preview | Loopback preview uses **synthetic** seed data only | Use local dev or hosted staging/production for real accounts |
| CORS error from browser | Origin not allowlisted | Use `http://localhost:3000` or `http://127.0.0.1:3000`; backend allowlist includes these |

### Mode 1 — Full local stack (real accounts, preserve data)

Use when you need your **existing** CyberDope user against the real database without changing hosted services.

1. Copy `backend/.env.example` → `backend/.env`.
2. Set `MONGODB_URI` to the **same** Atlas database your account lives in (production or staging).
3. Set `JWT_SECRET` to match that environment’s backend secret (required for consistent auth behavior).
4. Set `FRONTEND_URL=http://localhost:3000` (or your dev URL).
5. Terminal A: `cd backend && npm run dev` (port **5000**).
6. Terminal B: repo root `npm run dev` (port **3000**, proxies `/api` → localhost:5000).

Root `.env` is optional in this mode; unset `VITE_API_URL` lets the dev server use `/api` proxy.

**Do not** run seed scripts against a shared production database.

### Mode 2 — Frontend-only against hosted staging API

Use for UI work when staging has your test account.

Root `.env`:

```env
VITE_API_URL=https://cyberdope-api-staging.onrender.com/api
VITE_SOCKET_URL=https://cyberdope-api-staging.onrender.com
```

Then `npm run dev`. Staging CORS allowlists local dev origins.

### Mode 4 — Isolated production mirror (local Mongo only, real accounts)

Use after a **validated restore** from the encrypted production backup into loopback `mongod` on **`127.0.0.1:27030`** (`prod-dev-mirror` data dir under operator state). All writes stay on Bob; production Atlas is untouched.

1. Ensure `mongod` is listening on `127.0.0.1:27030` (operator-managed instance).
2. Backend env (never commit): `~/.local/state/cybot-dev/cyberdope-prod-local.env` — `MONGODB_URI=mongodb://127.0.0.1:27030/cyberdope`, **dev-only** `JWT_SECRET` (not production Render secret).
3. API: `~/.local/state/cybot-dev/run-prod-mirror-api.sh` (or `cd backend && DOTENV_CONFIG_PATH=… node -r dotenv/config server.js`).
4. Frontend: repo root `npm run dev` (proxies `/api` → `localhost:5000`).
5. Log in with your **existing production username/password**; session tokens are signed with the dev JWT and do not affect hosted environments.

Optional Cloudinary keys in the same env file only if you need new uploads; existing post media URLs may still load from remote storage.

### Mode 3 — Loopback private preview (recovered accounts + validated UI)

`cybot-cyberdope-preview.service` serves http://127.0.0.1:15173 with API on :18081. The preview MongoDB clone on :27028 is populated from the recovered local database (`cybot-mongodb.service` on :27027) via `clone_preview_db.js` when needed. Backend auth uses `~/.local/state/cybot-preview/preview-backend.env` (JWT/media keys from recovered Render env; **not** production Atlas).

Login smoke: `npx playwright test e2e/preview-loopback-login.spec.ts -c playwright.preview.config.ts`

When **`127.0.0.1:27030`** prod-mirror `mongod` is running and `~/.local/state/cybot-dev/cyberdope-prod-local.env` exists, **`cybot-cyberdope-preview.service`** automatically uses that database and dev JWT (not production Render secrets). Start/enable `cybot-prod-mirror-mongod.service` first; then open **http://127.0.0.1:15173** and sign in with your existing production **username/password** (tokens are preview-local only).

Hosted staging QA login: see [STAGING-LOGIN.md](STAGING-LOGIN.md) (no production credentials).

## Build and test gate

```bash
./node_modules/.bin/tsc --noEmit
npm run build
cd backend && npm test                              # full backend suite (CI runs the same on Node 20)
npm run test:e2e -- e2e/discover-desktop-smoke.spec.ts   # when Discover/feed changes
```

Playwright uses ephemeral Mongo on 4173/5001; it does not validate production login.

### Package completion (mandatory)

Do **not** report a development package complete until:

| Gate | Command / check | Pass criterion |
|------|-----------------|----------------|
| Local types + build | `tsc`, `npm run build` | exit 0 |
| Backend | `cd backend && npm test` | all tests pass locally (Bob: Node v24; GitHub Actions: Node 20) |
| GitHub Actions | push commit; open Actions run for that `head_sha` | Frontend + Backend + **Isolated Playwright E2E** jobs success |
| Hosted staging | `curl` staging `/api/health` + `build-meta.json` | revisions match promoted commit; smoke login optional |
| Production | read-only `/api/health` on production API | no deploy or env changes unless explicitly authorized |

**CI parity note:** `.github/workflows/ci.yml` uses Node **20**. If tests pass locally on v24 but fail in CI, reproduce with `nvm use 20` (or equivalent) in `backend/` before merging.

**Documented skips only:** any deliberate `test.skip`, job skip, or narrowed suite must state **why** in the task report or docs—never by disabling security/financial assertions.

**Example CI failure (2026-12-12):** commit `025cc8e` — `release-c-creator.test.js` “verified payment finality…” returned HTTP **429** `Payment execution is disabled` because the HTTP route reads process `PAYMENT_EXECUTION_ENABLED` (unset in CI). Fixed in `3b3e853` by scoping `PAYMENT_EXECUTION_ENABLED=true` and `PAYMENT_EMERGENCY_FREEZE=false` inside that test with `finally` restoration.

## Promoting work to hosted staging (authorization required)

Discover UI changes on branch `discover-direct` are **local only** until an approved deploy. No production deploy.

| Step | Owner | Action |
|------|--------|--------|
| 1. Code review | Dev | Merge/rebase `discover-direct` onto the branch Render/Vercel staging tracks (historically `feature/cyberdope-current` for API — confirm in Render dashboard before deploy). |
| 2. Frontend | Operator | Vercel project for **https://cyberdope-staging.vercel.app** with `VITE_DEPLOYMENT_ENV=staging`, `VITE_API_URL=https://cyberdope-api-staging.onrender.com/api`, `VITE_SOCKET_URL=https://cyberdope-api-staging.onrender.com` (see `docs/security/STAGING-REMEDIATION.md`). |
| 3. Backend | Operator | Only if API changes exist; deploy to `cyberdope-api-staging.onrender.com` (auto-deploy may be off — manual deploy). |
| 4. Verify | Anyone | `curl` staging health + `build-meta.json`; smoke login on staging frontend. |

Current observation (2026-12-12): staging frontend `build-meta.json` revision `357da80205977f9b5550170523abc217e0e16b1c`, staging API `70809b4d09b73653a905d3d6d78eb173a36de220`; local `discover-direct` at `af2377e` with additional uncommitted Discover work — **not** on staging until an authorized deploy.

**Discover → staging readiness (prepare only):**

| Gate | Command / check | Pass criterion |
|------|-----------------|----------------|
| Typecheck | `./node_modules/.bin/tsc --noEmit` | exit 0 |
| Build | `npm run build` | exit 0 |
| Discover smoke | `npm run test:e2e -- e2e/discover-desktop-smoke.spec.ts` | 2 passed (desktop + mobile projects) |
| Backend delta | `git diff backend/` on `discover-direct` | if auth/CORS/env changes → plan Render **staging** deploy; frontend-only → Vercel staging only |
| Post-deploy | `curl` staging health + `build-meta.json`; manual login on https://cyberdope-staging.vercel.app | revision matches promoted commit |

## What agents must not do without explicit user approval

- Production Vercel/Render deploys
- Password resets or user document deletes on Atlas
- Database restore, clone-overwrite, or migration on shared environments
- Changing Render/Vercel/Atlas environment variables or CSP on hosted services