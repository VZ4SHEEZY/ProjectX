# Staging demonstration dataset

**Purpose:** Populate **cyberdope_staging** with clearly labeled **fictional** creators, posts, and social graph data for Discover, Explore, Profile V2, and faction review — without implying real users, inflated metrics, or financial activity.

## What gets created

| Item | Detail |
|------|--------|
| Dataset id | `cyberdope_v1_demo` |
| Users | 20 personas (`demo_<faction>_<slug>`), one per canonical faction |
| Flags | `isStagingDemo: true`, `stagingDemoDataset: cyberdope_v1_demo` (not `isQaAccount`); all personas **`isCreator: true`** for testnet tip demos |
| Posts | Public-domain sample **videos** (Google sample bucket) + **images** (picsum) |
| Engagement | Real `Follow`, `likedBy`, and `Comment` rows only — **views stay 0** |
| Profiles | Profile V2 modules, themes, faction membership |
| Announcements | Global + one faction-scoped banner (staging copy) |
| Review account | `qa_review52_primary` is **preserved**; seed adds follows to demo creators when present |

Demo creator passwords are disposable and **not** for operator login. Use your existing review credentials file on Bob (`~/.local/state/cybot/staging-credentials/`).

## Media / Cloudinary isolation

This dataset **does not** use production Cloudinary (`dil7610ac`) or staged uploads. Assets are HTTPS links to authorized demonstration hosts (sample video bucket, picsum, dicebear avatars).

If operators later bind a **dedicated staging Cloudinary** account, uploads remain optional; this seed path stays valid without provider credentials.

Render service direct env (2026-12-12): no production cloud name on staging API; inherited env-group credentials remain operator-attested per `docs/security/STAGING-PROGRESSION-CANARY.md`.

## Apply on hosted staging (operator)

Requires `QA_E2E_ENABLED=true` and the `x-qa-e2e-secret` header (same guard as `/api/qa/seed`).

```bash
curl -sS -X POST "https://cyberdope-api-staging.onrender.com/api/qa/demo" \
  -H "content-type: application/json" \
  -H "x-qa-e2e-secret: $QA_E2E_SECRET" \
  -d '{"datasetId":"cyberdope_v1_demo","preserveReviewUsername":"qa_review52_primary"}'
```

Re-running the command **upserts additively** by default (creators/posts by stable tags; no wipe). Pass `"replace": true` only when an operator intentionally rebuilds demo rows. It does **not** delete `qa_*` QA accounts or `qa_review52_*` permanent review users.

Remove demonstration data:

```bash
curl -sS -X DELETE "https://cyberdope-api-staging.onrender.com/api/qa/demo/cyberdope_v1_demo" \
  -H "x-qa-e2e-secret: $QA_E2E_SECRET"
```

## Local / CI test

```bash
npm test --prefix backend -- tests/staging-demo-seed.test.js
```