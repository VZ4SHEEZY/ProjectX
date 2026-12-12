# Hosted staging login (safe accounts)

Use **https://cyberdope-staging.vercel.app** only. Staging talks to **https://cyberdope-api-staging.onrender.com** and the **`cyberdope_staging`** Atlas database (`cluster0.7rszmkk.mongodb.net`). It is **not** production: do not use production usernames/passwords here.

## Recommended: synthetic QA accounts

Staging is seeded with `isQaAccount: true` users (usernames like `qa_canonical_*`, `qa_*`). These exist only on staging and are safe for UI/regression review.

1. Open the staging frontend and use **LINK_IN**.
2. Sign in with a **staging QA email or username** and the password your operator issued for the staging QA dataset (commonly the disposable E2E pattern: the isolated Playwright seed password documented in your operator runbook — **not** stored in this repo).
3. If login fails with `Invalid credentials`, request a staging QA credential rotation from the operator; do **not** copy production users into staging.

## Do not

- Paste production `MONGODB_URI` or JWT into staging services.
- Restore production backups into `cyberdope_staging`.
- Use personal production accounts on staging unless an operator has explicitly created a **staging-only** mirror account (not part of this workflow).

## Local equivalents

| Goal | URL |
|------|-----|
| Production-like data, isolated writes | Loopback preview on **http://127.0.0.1:15173** when prod-mirror Mongo is up (see `docs/DEVELOPMENT-WORKFLOW.md` Mode 4) |
| Disposable QA only | Playwright isolated e2e or legacy preview QA DB |