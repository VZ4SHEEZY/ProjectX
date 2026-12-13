# Platform owner and admin dashboard

## Canonical owner identity

| Field | Value |
|-------|--------|
| Username | `vz4sheezy` |
| User ID | `69c03c1f50bf927b744dd5d9` |
| Production database | `cyberdope` on `cluster0.qdpgx7l.mongodb.net` (27 users in 2026-12-12 encrypted backup) |

Administrative authority is enforced **only** for this immutable user id (`PLATFORM_OWNER_USER_ID`). The legacy `User.isAdmin` flag cannot grant access to other accounts; user saves clear `isAdmin` on non-owners.

## Admin UI (original implementation)

| Item | Detail |
|------|--------|
| URL | https://cyberdope-staging.vercel.app/admin (shell route; nav **ADMIN** when `isAdmin`) |
| Component | `components/AdminDashboard.tsx` |
| Tabs | **STATS** (`GET /api/admin/stats`), **ANNOUNCEMENTS** (`POST /api/announcements`), **MODERATION** (`ModerationQueue` / `/api/moderation/*`) |
| Moderator-only | Users with `PlatformRole: moderator` but not owner see moderation queue only (no stats/announcements) |

Additional owner-only APIs: `GET /api/admin/diagnostics`, `GET /api/admin/platform-owner/diagnostics`, `POST /api/creator/verify-admin`, `GET /api/tips/audit/verify`, Outrider operator routes, story cleanup, seed-feed.

## Audit findings (2026-12-13)

### Production

- Encrypted backup `cyberdope-production-20261211T1626Z` attests `vz4sheezy-present`; independent restore counted **27** users.
- Production API/Mongo not modified by this package.

### Staging (before restore)

- **No** `vz4sheezy` user.
- Rogue `gate6y_muf8c4cv` held `isAdmin: true` and active `platform_owner` role.

### Staging admin incident (root cause)

| Factor | Detail |
|--------|--------|
| Account shape | Disposable staging signup (`gate6y_muf8c4cv`, `@example.invalid`), **not** a `qa_*` seed user (`isQaAccount: false`). |
| Privilege source | **Before 2026-12-13 hardening**, `hasPlatformRole(..., 'admin')` treated **any** `User.isAdmin === true` **or** active `PlatformRole: platform_owner` as full administrator. Staging never had the canonical owner document, so a leftover `isAdmin` + `platform_owner` row granted `/admin` and `/api/admin/*`. |
| Likely path | Manual/QA database promotion or Release 1 migration backfill (`legacy_primary_admin`) against a staging database that lacked user `69c03c1f50bf927b744dd5d9` — **not** exposed via `/api/qa/seed` (seed users are not given `isAdmin`). |
| Fix | `PLATFORM_OWNER_USER_ID` id-bound auth; owner bootstrap demotes non-owner `isAdmin` and revokes foreign `platform_owner` roles; QA routes unmounted on production. |

### Codebase

- `AdminDashboard` and `/api/admin` routes **unchanged** in scope — not replaced.
- Prior `hasPlatformRole` allowed any `isAdmin: true` user → **hardened** to owner id only (moderators remain role-based, no full admin).

## Staging restore

```bash
npm run staging:platform-owner:bootstrap
```

Calls `POST /api/qa/platform-owner-bootstrap` (QA secret). Creates/updates `vz4sheezy` at the canonical `_id`, revokes other admins, ensures `platform_owner` role. Optional bcrypt import: `~/.local/state/cybot/staging-credentials/vz4sheezy-production-password.bcrypt` (operator-only, never commit).

New staging login password written once to `vz4sheezy-staging-admin.json` when generated — **does not** change production credentials.

## Verification

- `backend/tests/platform-owner-authorization.test.js`
- `e2e/hosted-staging-admin.spec.ts` (unauthenticated + QA denial; owner UI with `STAGING_OWNER_PASSWORD`)