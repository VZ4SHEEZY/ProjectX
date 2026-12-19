# Production activation blockers (documentation only)

This milestone validates **staging buyer-demo** behavior. The following remain **required before production activation** of payments, Drips GA, and large-scale NSFW — none are completed by staging Drips work alone.

## Security and infrastructure

- Staging CSP still allows production API origins in some builds — attested tightening per `docs/security/STAGING-REMEDIATION.md` and `STAGING-PROGRESSION-CANARY.md`
- Atlas least-privilege roles applied on **production** cluster (`deployment/staging/atlas-roles.json` is planning artifact)
- Dedicated **staging Cloudinary** vs production `dil7610ac` — operator attestation + upload round-trip
- Render/Vercel production deploy approvals and rollback runbooks

## Age verification

- NSFW gates depend on `isAgeVerified` user flag — production identity vendor and policy review
- Jurisdictional compliance not certified by hosted E2E

## Financial activation

- `PAYMENT_EXECUTION_ENABLED`, `PAYMENT_EMERGENCY_FREEZE`, daily limits (`docs/security/FINANCIAL-CONTROLS.md`)
- AI financial automation blocks remain **on**
- Base Sepolia / TipRouter staging ≠ mainnet activation
- No NFT marketplace or Drip **purchase** ledger in this release

## Product flags

- `VITE_DRIPS_MEMORIES_ENABLED` **must remain false** on production until creative + legal sign-off
- Progression worker canary and `CYBERDOPE_STAGING_PROGRESSION_LIVE` boundaries

**Staging isolation:** production MongoDB and credentials are not modified by verification scripts in this repository.