# Staging owner credential reconciliation (operator)

**Canonical owner:** `vz4sheezy` · **ID:** `69c03c1f50bf927b744dd5d9`  
**Scope:** staging only · **No** production password changes in this procedure.

## What diagnostics show (2026-12-20)

`npm run staging:owner:diagnose` reports:

- Public profile **HTTP 200** with correct owner id.
- Auth route healthy (**401** on invalid probe, not 503).
- **HTTP 401** `invalid_credentials` for both `STAGING_OWNER_PASSWORD` (env) and `vz4sheezy-staging-admin.json` (file).

## Likely explanation

1. **Production bcrypt import** (`docs/security/STAGING-OWNER-PASSWORD-SYNC.md`) set the staging user hash to match production at import time.
2. **`vz4sheezy-staging-admin.json`** may still hold an **older generated staging password** from a prior `staging:platform-owner:bootstrap` run that wrote a *new* random password while the database retained the **imported production hash**.
3. **Stale shell env** `STAGING_OWNER_PASSWORD` can override the file in hosted E2E and cause false failures even when the file is correct.

This is **credential source drift**, not missing owner account or admin authorization code regression.

## Secure recovery (requires explicit owner approval)

**Do not** run these steps without operator sign-off. **Do not** copy production passwords into chat, git, or Telegram.

### Option A — Staging-only password (recommended)

1. Unset stale env: `unset STAGING_OWNER_PASSWORD` in shells used for E2E.
2. On staging only, run `npm run staging:platform-owner:bootstrap` **without** `passwordHash` import so bootstrap generates a **new staging-only password** and writes it once to `~/.local/state/cybot/staging-credentials/vz4sheezy-staging-admin.json`.
3. Confirm with `npm run staging:owner:diagnose` → `ownerLoginAttempts[].category` = `authenticated_ok` (file source).
4. Run `npm run test:e2e:hosted-staging -- --grep "vz4sheezy owner"`.

### Option B — Re-sync hash import (convenience, higher blast radius)

Only if operator intentionally wants staging login to match a **known production password** and accepts reuse risk per `STAGING-OWNER-PASSWORD-SYNC.md`:

1. Authorized `POST /api/qa/platform-owner-bootstrap` with `passwordHash` from operator-held bcrypt file (never commit).
2. Update or delete `vz4sheezy-staging-admin.json` so it does not contradict the imported hash.
3. Re-run diagnose + admin E2E.

### Option C — No database change

Operator logs into staging UI manually with the password that matches the **current** staging hash (if known), then rotates locally and documents the file/env sources above.

## Verification without owner password

- `node --test backend/tests/platform-owner-authorization.test.js` (local, in-memory).
- Hosted access matrix: QA account **403** on `/api/admin/stats` (included in `staging:profile:access-e2e`).