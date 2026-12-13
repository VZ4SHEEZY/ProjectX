# Phase 4 — Trust and buyer diligence

**Status:** Documentation package complete (2026-12-13); media inventory awaits operator-approved snapshot.  
**Scope:** Documentation and offline inventory tooling only until an operator-approved metadata snapshot exists. No production mutations.

## 4.1 Media exposure inventory

Follow `docs/security/MEDIA-STORAGE-AND-DELIVERY.md` § remediation workflow:

1. Operator exports approved metadata snapshot JSON (`posts`, `users` fields documented in security guide).
2. Run offline: `node backend/scripts/media-exposure-inventory.js /path/to/approved-snapshot.json` with `MEDIA_INVENTORY_SALT` set operator-side.
3. Reconcile report categories with provider metadata; separate approval before any live revoke.

**Completed (mirror only):** Operator loopback restore of `cyberdope-production-20261211T1626Z` → metadata export → offline inventory (**12** posts, **0** risk categories). Summary: `deployment/audits/media-exposure-production-backup-20261211-summary.json`. Raw snapshot under `artifacts/` (gitignored). Live provider revoke still requires separate approval.

## 4.2 Moderation and restricted media (data room)

| Artifact | Location |
|----------|-----------|
| Moderation queue + enforce API | `backend/routes/moderation.js`, Release C tests |
| NSFW / age gate | `docs/release-c/RELEASE-C.md`, `restricted-media-upload` tests |
| Audit trail | `AuditLog` model, moderation audit route |
| Financial audit chain | `docs/security/FINANCIAL-CONTROLS.md`, `GET /api/tips/audit/verify` (owner only) |
| Trust narrative | `docs/CYBERDOPE-V1-ROADMAP.md` §2.12 |

Buyer-facing summary doc: [`docs/data-room/MODERATION-AND-TRUST.md`](./data-room/MODERATION-AND-TRUST.md).

## 4.3 Stale documentation touch-ups

- [x] `docs/02-FEATURES.md` — admin lines reference owner id + `PLATFORM-OWNER-ADMIN.md`
- [x] `README.md` — payment line → TipRouter / staging monetization doc
- [x] `docs/04-RISKS.md` — admin risk reflects id-bound server auth
- [x] `docs/STAGING-LOGIN.md` — staging owner login pointer (password not in repo)

## Gates

- Local backend tests + CI green on `discover-direct`
- Hosted staging smoke (including admin denial + owner path when creds present)