# Personal Worlds & Creator Experience — spec reconciliation

**Checkpoint:** after organic Drips `088b1e6` / `034d3ca` · **Scope:** staging experience preview + existing classic routes.

## Original vision (recovered)

| Source | Intent |
|--------|--------|
| `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md` | TikTok + **MySpace** + Web3 + factions; creator-controlled monetization; profile HTML/CSS customization |
| `docs/CYBERDOPE-CREATIVE-DIRECTION.md` | Profiles = personal terminals with **MySpace depth**; OS discipline |
| Profile V2 (shipped) | `ProfileLayout`, `ProfileModule`, `ThemeEditor` — tokens/modules, **no arbitrary scripts** |
| `backend/services/profileValidation.js` | Rejects `customCss` on save — **fail-closed** vs unsafe HTML/CSS |
| Rewards / Drips | `ProfileLayout.progressionCosmetics`, `dripCosmetics`; `ThemeEditor` REWARDS tab |
| Creator | `CreatorStudio`, `PostComposer`, `DripStylePicker`, testnet tips only — **no financial activation** |

**Reconciliation:** MySpace expressiveness is delivered via **theme tokens, layouts, modules, Top 8, faction skins, progression cosmetics, Drips** — not executable custom HTML. Legacy `ProfileDesignModal` custom CSS remains client-only legacy; server strips unsupported theme fields.

## Existing inventory (use, don’t rebuild)

| Area | Status | Primary code |
|------|--------|----------------|
| Profile V2 modules | ✅ Shipped | `ProfileV2Modules`, `PROFILE_MODULE_REGISTRY`, `profileAPI` |
| Theme Editor / Studio | ✅ Shipped | `ThemeEditor.tsx` (`profile-v2-studio`) |
| Top 8 | ✅ Widget | `TopFriendsWidget` |
| Layout / typography / colors | ✅ Tokens | `profileV2Themes.ts`, `ProfileLayout.theme` |
| Faction visual influence | ✅ | `factionStarterTheme`, faction motifs |
| Progression cosmetics | ✅ | `applyProgressionCosmetics`, REWARDS tab |
| Drip styles (creator default) | ✅ Staging | `dripCosmetics.defaultDripStyleId` |
| Organic Drips (preview) | ✅ | `DripView` on experience discover/explore |
| Public profile viewer | ✅ | `UserProfilePage` + server module locks |
| Creator Studio | ✅ Partial | `CreatorStudio.tsx` — content list, activate, testnet earnings |
| Post composer | ✅ | `PostComposer` — drip pick, NSFW flags |
| Access rules | ✅ Server | Module `accessRule`, `canViewPost`, `SecureMedia` |
| Admin / owner | ✅ | `PLATFORM_OWNER_USER_ID`, `AdminDashboard` |

## Gaps (this session + backlog)

| Gap | Session work | Remaining |
|-----|--------------|-----------|
| Terminal-only experience preview profile | **Unified Personal World**; matrix look from **theme tokens** only | Polish module spacing (UX-022) |
| Viewer-state preview for owners | **Toolbar** + `previewModulesForViewer` (client demo) | Server-driven preview API for exact parity |
| Example profile gallery | **3 presets** + live `pw_*` staging profiles | Desktop capture + multi-viewer matrix automation |
| Unified mobile Creator Studio shell | **Experience route** + composer wizard | Schedule step, crop/trim, analytics |
| Publishing flow end-to-end | **PostComposer** 7-step wizard + drafts | NSFW publish gate, NFT UI inactive |
| Music / atmosphere | Marquee + atmosphere CSS | Profile music module (not started) |
| Custom video backgrounds | Token `backgroundImage` only | Hosted video backgrounds with perf caps |

## Content access (unchanged guarantees)

- NSFW / premium / subscriber gates enforced in API + `SecureMedia` — **not** client blur alone.
- Owner preview cannot weaken server rules for real media URLs.
- `DRIPS-AND-MEMORIES-SPEC.md` — tap-to-reveal; organic renderer preserved on preview surfaces.

## Administrator continuity

- Canonical owner: **`vz4sheezy`** / **`69c03c1f50bf927b744dd5d9`** (`docs/PLATFORM-OWNER-ADMIN.md`).
- Verification: `node --test backend/tests/platform-owner-authorization.test.js`; staging E2E `e2e/hosted-staging-admin.spec.ts` (requires operator credentials).
- Experience preview: `/admin` link for owner accounts only via `ProfileGrid` / `onOpenAdmin`.
- **No** password resets or account recreation in this package.

## Staging review URLs

- https://cyberdope-staging.vercel.app/experience-preview/profile — your Personal World
- https://cyberdope-staging.vercel.app/experience-preview/worlds — three example layouts
- https://cyberdope-staging.vercel.app/experience-preview/creator — Creator Studio + journey
- Classic: https://cyberdope-staging.vercel.app/profile

## Music & video backgrounds

- **Shipped:** Safe **image** URLs via `ProfileLayout.theme.backgroundImage` and banner fields (server-sanitized tokens).
- **Not shipped:** Autoplay profile music or full-screen video backgrounds — browser autoplay/sleep policies and mobile data caps. Documented for a future optional muted loop module with user gesture unlock.

## Functional integration (session 2)

- `POST /api/qa/personal-worlds` + `npm run staging:personal-worlds:seed` — additive staging accounts `pw_neon_parlor`, `pw_gold_archive`, `pw_binary_ops`.
- `/experience-preview/worlds` loads live `GET /api/profiles/:username` (server module locks).
- **PostComposer** integrated 7-step publish wizard with draft save and audience confirmation.
- `backend/tests/synthetic-restricted-media.test.js` — synthetic URL authorization checks.
- `e2e/hosted-staging-profile-access-matrix.spec.ts` — multi-viewer staging API matrix (`npm run staging:profile:access-e2e`).
- `npm run staging:owner:diagnose` → `docs/staging-performance/owner-login-diagnosis.json` (sanitized; no secrets).
- `npm run staging:profile:access-matrix` → `docs/staging-performance/profile-access-matrix.json` (three worlds HTTP 200, distinct layouts).
- Staging revision parity at **`0021cbe`** (FE + API aligned).

## Hours (sessions 1–2)

| Block | h |
|-------|---:|
| Session 1: spec + Personal World shell + routes | ~7 |
| Session 2: seed accounts, worlds API, composer wizard, security tests, deploy | ~6 |
| **Total** | **~13** |

**Revised remaining (profile + studio epic):** **12–20h** after **`146dc97`→next** slice (2026-12-26): experience nav + atmosphere presets + composer journey (**~3.6h**); advanced Studio modules (featured, achievements, collections showcase), grid placement, visualIdentity overrides, live audience preview, collections API gate, Creator analytics panel, Drip glass/mercury polish (**~4–6h** this package). Still open: server-driven preview parity, classic route promotion (owner), profile persistence E2E across devices, crop/trim in composer, full collection drip preview on profile.