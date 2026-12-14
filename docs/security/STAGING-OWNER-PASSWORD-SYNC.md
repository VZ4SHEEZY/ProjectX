# Security note: staging owner password hash sync (2026-12-14)

## What happened

Staging `vz4sheezy` (`69c03c1f50bf927b744dd5d9`) received the **bcrypt password hash** copied from the verified **read-only** production mirror (`cyberdope-production-20261211`), via guarded `POST /api/qa/platform-owner-bootstrap` with `passwordHash`. Production MongoDB was **not** written.

## Implications

| Topic | Assessment |
|--------|------------|
| Production compromise | **None** from this action alone |
| Credential reuse | Staging login now accepts the **same password** as production if hashes match — classic staging/production password reuse risk |
| Staging DB exposure | Anyone with staging Atlas read access sees a bcrypt hash equivalent to production for that account; offline cracking attempts apply to **both** environments if passwords are shared |
| Operator disk | `vz4sheezy-production-password.bcrypt` on Bob (mode `600`) is as sensitive as any hash material |
| Audit | Prefer distinct staging passwords when threat model requires it; use hash sync only for operator convenience |

## Not repeated

Do not re-import or change `vz4sheezy` on staging without explicit operator authorization.