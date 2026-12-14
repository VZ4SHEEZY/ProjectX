# Hosted staging login (safe accounts)

Use **https://cyberdope-staging.vercel.app** only. Staging talks to **https://cyberdope-api-staging.onrender.com** and the **`cyberdope_staging`** Atlas database (`cluster0.7rszmkk.mongodb.net`). It is **not** production: do not use production usernames/passwords here.

## Recommended: disposable QA accounts (staging only)

Hosted staging enables the guarded QA control plane when `QA_E2E_ENABLED=true`. An operator can create fresh `isQaAccount: true` users (usernames like `qa_<runId>_primary`) via `POST /api/qa/seed` with the `x-qa-e2e-secret` header. Passwords are returned once in that response and are **not** stored in git.

The database may also hold older **acceptance** users (for example `releasea_*`, `r3emtw2no7g_primary`) from prior operator runs. Those passwords are not documented here.

### Sign in for UI review

1. Open **https://cyberdope-staging.vercel.app/auth** and choose **LINK_IN**.
2. Use the **email or username** field with a staging-only QA identity and its one-time password (operator runbook or the credentials file under `~/.local/state/cybot/staging-credentials/` on Bob — never commit passwords).
3. Example shape after a `review52` seed: username `qa_review52_primary`, email `qa_review52_primary@example.invalid`.
4. Permanent review account `qa_review52_primary`: see [STAGING-REVIEW52-ACCOUNT.md](./STAGING-REVIEW52-ACCOUNT.md). Credentials live in `review52-20261211.json` on the operator host. Routine `npm run staging:review52:seed` **preserves** the account; do **not** use `REVIEW52_FORCE_RESEED=1` unless you intend to wipe review data and get a new password.

## Do not

- Paste production `MONGODB_URI` or JWT into staging services.
- Restore production backups into `cyberdope_staging`.
- Use personal production accounts on staging unless an operator has explicitly created a **staging-only** mirror account (not part of this workflow).

## Platform owner (staging administrator)

The canonical platform owner account **`vz4sheezy`** (user id **`69c03c1f50bf927b744dd5d9`**) exists on staging after `npm run staging:platform-owner:bootstrap`. When staging is synchronized with the verified production mirror, the **same password and email** (`vz4sheezy@gmail.com`) work at **LINK_IN** — use the **email or username** field. Optional bcrypt import path: `~/.local/state/cybot/staging-credentials/vz4sheezy-production-password.bcrypt`. Production database credentials are never modified.

After login, open **https://cyberdope-staging.vercel.app/admin** for the original admin dashboard (stats, announcements, moderation). See [PLATFORM-OWNER-ADMIN.md](./PLATFORM-OWNER-ADMIN.md).

## Staging demonstration dataset

For populated Discover/Explore review (fictional creators, not production data), see [STAGING-DEMO-DATASET.md](./STAGING-DEMO-DATASET.md). This does not replace your personal `qa_review52_*` review login.

## Local equivalents

| Goal | URL |
|------|-----|
| Production-like data, isolated writes | Loopback preview on **http://127.0.0.1:15173** when prod-mirror Mongo is up (see `docs/DEVELOPMENT-WORKFLOW.md` Mode 4) |
| Disposable QA only | Playwright isolated e2e or legacy preview QA DB |