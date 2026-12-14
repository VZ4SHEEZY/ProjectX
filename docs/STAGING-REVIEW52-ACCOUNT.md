# Permanent staging review account (`qa_review52_primary`)

## Purpose

`qa_review52_primary` is the operator’s **regular-user** staging identity for reviewing CyberDope changes. It is separate from **`vz4sheezy`** (platform owner).

## Credentials (never in git)

- File on Bob: `~/.local/state/cybot/staging-credentials/review52-20261211.json` (mode `600`)
- Login: **LINK_IN** with username `qa_review52_primary` or email `qa_review52_primary@example.invalid`
- Password: the `password` field in that file (rotates only when a **forced** re-seed runs)

## Why login can “suddenly” fail

`POST /api/qa/seed` with `runId: review52` **used to** call `removeQaData`, which **deleted** all `qa_review52_*` users and recreated them with a **new password**. Any password you memorized from an earlier seed became invalid.

**Fix (2026-12-14):** `review52` is a **permanent** run id. Routine seed returns `preserved: true` and does **not** delete users or rotate passwords.

Forced rebuild (wipes review52 data and issues a new password):

```bash
REVIEW52_FORCE_RESEED=1 npm run staging:review52:seed
```

## Hosted E2E

`npm run test:e2e:hosted-staging` only **reads** `review52-20261211.json` for `STAGING_LOGIN_*`. It does **not** call `/api/qa/seed` or delete review accounts.

## Demo / progression seeds

`POST /api/qa/demo` and progression demo seeds **preserve** `qa_review52_primary` by username (`preserveReviewUsername`). They do not delete the review user.