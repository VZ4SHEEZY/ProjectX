# Moderation, trust, and safety (buyer data room)

**Audience:** Diligence reviewers evaluating CyberDope V1 social + testnet monetization.  
**Scope:** Describes shipped controls in this repository and staging demonstration posture. **Production databases and credentials are not modified** by diligence documentation.

## Executive summary

CyberDope V1 combines user-generated social content with optional **Base Sepolia testnet USDC tips** via an on-chain **TipRouter** contract. Trust controls prioritize **fail-closed** behavior for restricted media, **audited moderation actions**, **immutable platform-owner administration**, and a **hash-chained financial audit trail** for tips. Staging (`cyberdope_staging`) is isolated from production Atlas and uses operator-only secrets.

## Content reporting and moderation queue

| Capability | Implementation |
|------------|----------------|
| User reports | `POST /api/moderation/reports` — reasons: harassment, spam, illegal_content, privacy, other |
| Queue | `GET /api/moderation/queue` — reported posts (moderator role) |
| Enforcement | `POST /api/moderation/enforce` — `remove`, `dismiss`, `suspend_user` (suspend requires admin/owner) |
| Audit trail | `GET /api/moderation/audit` + `AuditLog` documents (`moderation_remove`, `moderation_dismiss`, `moderation_suspend_user`) |
| UI | `ModerationQueue` in `/admin` (owners and moderators) |

Enforcement runs in a MongoDB transaction: content state updates and audit rows commit together; failed enforcement returns **503** with no unaudited side effects (see Release C acceptance tests).

**Privileged account protection:** Moderators and the platform owner cannot be suspended through the standard enforce path.

## Restricted and NSFW media

Ingress rejects declared restricted uploads before storage (NSFW flags, private/monetized visibility without authority, legacy exploit paths). Managed delivery proxies bytes only after post/privacy/moderation checks; public CDN URLs are not handed to clients for new authenticated assets.

**Buyer note:** Historical public Cloudinary `/upload/` URLs may still exist for legacy content. Remediation is **offline inventory only** until an operator-approved metadata snapshot is processed — see `docs/security/MEDIA-STORAGE-AND-DELIVERY.md` and `backend/scripts/media-exposure-inventory.js`. No live revoke without separate approval.

## Platform administration

| Item | Detail |
|------|--------|
| Canonical owner | User id `69c03c1f50bf927b744dd5d9`, username `vz4sheezy` |
| Enforcement | `PLATFORM_OWNER_USER_ID` + `platformAuthorization` — **only** this id receives `admin` / `platform_owner`; other accounts cannot retain `isAdmin` |
| Admin UI | `AdminDashboard.tsx` — stats, announcements, moderation (original implementation, not replaced) |
| Operator doc | `docs/PLATFORM-OWNER-ADMIN.md` |

Frontend checks mirror API authorization; **every admin and moderation route re-validates roles on the server**.

## Creator and payments trust boundary

- **Production:** Payment execution remains disabled; no mainnet tipping in V1 buyer scope.
- **Staging:** Optional testnet tips when `PAYMENT_EXECUTION_ENABLED` and TipRouter env are configured (`docs/STAGING-WEB3-MONETIZATION.md`).
- Creator capability can be restricted when moderation marks a creator `suspended` or `revoked` (`creator.js`).
- **Financial audit:** `FinancialAuditEntry` hash chain; owner-only `GET /api/tips/audit/verify` — see `docs/security/FINANCIAL-CONTROLS.md`.

## Environment isolation

| Environment | API | Database |
|-------------|-----|----------|
| Staging demo | `cyberdope-api-staging.onrender.com` | `cyberdope_staging` |
| Production | `cyberdope-api` (unchanged by diligence) | `cyberdope` |

Staging QA routes (`/api/qa/*`) are gated by secrets and intended for operator bootstrap only (e.g. platform owner restore, demo seeds).

## Automated assurance (representative)

- `backend/tests/restricted-media-upload.test.js` — fail-closed ingress and delivery
- `backend/tests/release-c-creator.test.js` — moderation reports, enforce, audit, transaction failure safety
- `backend/tests/platform-owner-authorization.test.js` — exclusive owner admin
- `backend/tests/financial-audit.test.js` — tip audit chain
- Hosted smoke: `e2e/hosted-staging-admin.spec.ts` (denial + owner path when credentials present)

## Known V1 gaps (honest positioning)

| Gap | Plan |
|-----|------|
| Legacy media exposure inventory | Operator-approved snapshot + offline script; separate revoke approval |
| Full user→user reporting taxonomy beyond post reports | Roadmap §2.12 basic reporting |
| Real analytics dashboard | V2 |
| WCAG accessibility pass | V2 |

## Related documents

- `docs/CYBERDOPE-V1-ROADMAP.md` §2.12 Admin, trust, and safety
- `docs/release-c/RELEASE-C.md` — creator studio and restricted content rules
- `docs/PHASE-4-TRUST-DILIGENCE.md` — diligence work package status
- `docs/MONETIZATION-AND-REWARDS.md` — rewards vs payments boundaries