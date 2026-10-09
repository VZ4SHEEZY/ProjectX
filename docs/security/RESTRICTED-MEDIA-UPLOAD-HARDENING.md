# Restricted media upload hardening

The V1 probe reproduced `POST /api/upload/video` with multipart `isNSFW=true` from an unverified account returning 201 and a public Cloudinary media URL. The upload handler wrote storage and a published Post before applying any age authorization. GridFS video/image upload handlers had the same authorization omission. Ordinary post reads enforced age restrictions, but that could not revoke an already-issued public CDN URL.

All media upload ingress now shares a backend authorization gate after bounded multipart parsing and before any provider/database write. Restriction flags normalize explicitly; ambiguous/duplicated flags are rejected rather than coerced to false. Declared NSFW content requires the existing provider-backed age decision. That decision currently fails closed, including for legacy verified, creator and admin flags. Even a verified decision cannot grant restricted uploads through endpoints that issue public references: restricted delivery remains unavailable. Nonpublic visibility, paid monetization and access-rule metadata are rejected so they cannot silently become public media. Public, free SFW uploads retain their existing response contracts; sensitivity warnings alone do not imply adult content.

GridFS video, image and thumbnail delivery share the existing post policy, including author activity, privacy, moderation and age restrictions. Responses are private/no-store to avoid caching an authorized response for other viewers. Thumbnails are currently generic placeholders but still require the associated post's authorization. The actual GridFS round-trip tests found pre-existing callback assumptions incompatible with the installed MongoDB driver. Upload completion now uses the driver's persisted file document, reads/deletes await its promise APIs, and deletion compares canonical owner IDs. Only the owner can delete stored SFW media.

Regression coverage: the original probe; every Cloudinary/GridFS ingress; unavailable verification and legacy flags; anonymous, invalid-token and suspended accounts; malformed/duplicate flags and gated metadata; a test-only verified decision without restricted delivery permission; legitimate SFW storage/streaming/deletion; restricted owner/anonymous delivery denial; privacy, moderation and deactivated-author delivery denial. Storage-provider responses are mocked only in disposable local tests; GridFS uses a real disposable MongoDB replica set. No verification adapter, payment activation or external credentials are added.

## Remaining boundaries

- There is no legitimate age-verification integration or authorized private CDN delivery. Restricted uploads intentionally remain disabled. Future enablement requires both verified identity/permissions and authenticated delivery; age verification alone must not unlock these public upload endpoints.
- This fix cannot revoke public CDN URLs created before it is deployed. An approved environment-specific inventory and quarantine/deletion of legacy restricted public assets remains necessary. No external assets or production services were accessed or modified here.
- Declared SFW flags are not automated content classification. Existing reporting/moderation still applies; do not claim that a client-supplied SFW flag proves the bytes contain no restricted material.
- Legacy static `/uploads` delivery and externally supplied/public CDN references are not converted into private storage by this bounded fix. Review any existing restricted assets there before enabling restricted-content features.
- This is a local commit only. Staging and production remain unchanged until separately approved deployment.

## Validation

Original disposable probe: before **201**, restricted post created and URL returned; after **403**, no URL issued. Complete backend: **257 passed**, including **11** new regression cases. Desktop/mobile browser: **56 passed / 18 explicit skips** (external wallet 2, approved progression manifest 4, opt-in visual 10, project-specific coverage 2). TypeScript and production frontend build pass. Tests use an isolated source snapshot and transient databases; no live environment is changed.
