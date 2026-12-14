# Staging password remediation plan (operator-authorized steps only)

## Context

Staging `vz4sheezy` received a **production bcrypt hash copy** (see `STAGING-OWNER-PASSWORD-SYNC.md`). That enables password reuse — convenient but increases blast radius if staging DB leaks.

## Goals

- Keep **production password unchanged** unless operator explicitly rotates production
- Optionally move staging to a **unique** password without breaking review workflows

## Recommended phases (no step runs without your OK)

1. **Operator confirms** production password works on staging (LINK_IN).
2. **Generate staging-only password** locally; run bootstrap with `password` field (not hash import) **only on staging** — updates staging hash only.
3. **Update** operator `vz4sheezy-staging-admin.json` via bootstrap output; **delete** or archive `vz4sheezy-production-password.bcrypt` on disk.
4. **Document** in runbook; never commit secrets.
5. **Optional:** schedule periodic staging-only rotation (quarterly) with no production touch.

## Out of scope without explicit authorization

- Production MongoDB writes
- Forced password reset emails / auth provider changes
- Committing credentials to git or Telegram