# Phase 4 — Trust and buyer diligence

**Status:** In progress (post platform-owner restore `0e5ba53`).  
**Scope:** Documentation and offline inventory tooling only until an operator-approved metadata snapshot exists. No production mutations.

## 4.1 Media exposure inventory

Follow `docs/security/MEDIA-STORAGE-AND-DELIVERY.md` § remediation workflow:

1. Operator exports approved metadata snapshot JSON (`posts`, `users` fields documented in security guide).
2. Run offline: `node backend/scripts/media-exposure-inventory.js /path/to/approved-snapshot.json` with `MEDIA_INVENTORY_SALT` set operator-side.
3. Reconcile report categories with provider metadata; separate approval before any live revoke.

**Not started:** No approved production snapshot is attached to this repo.

## 4.2 Moderation and restricted media (data room)

| Artifact | Location |
|----------|-----------|
| Moderation queue + enforce API | `backend/routes/moderation.js`, Release C tests |
| NSFW / age gate | `docs/release-c/RELEASE-C.md`, `restricted-media-upload` tests |
| Audit trail | `AuditLog` model, moderation audit route |
| Financial audit chain | `docs/security/FINANCIAL-CONTROLS.md`, `GET /api/tips/audit/verify` (owner only) |
| Trust narrative | `docs/CYBERDOPE-V1-ROADMAP.md` §2.12 |

Buyer-facing summary doc: _pending_ (`docs/data-room/MODERATION-AND-TRUST.md`).

## 4.3 Stale documentation touch-ups

- [ ] `docs/02-FEATURES.md` — admin line should reference owner id + `PLATFORM-OWNER-ADMIN.md` (docs only)
- [ ] `README.md` — payment line → TipRouter / staging monetization doc
- [ ] `docs/04-RISKS.md` — admin risk section reflects id-bound auth (not username-only)

## Gates

- Local backend tests + CI green on `discover-direct`
- Hosted staging smoke (including admin denial + owner path when creds present)