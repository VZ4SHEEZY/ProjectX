# CyberDope V1 consolidated development roadmap

**Purpose:** Single planning document for buyer-demo-ready V1, synthesizing the codebase, historical blueprint, release trains (A–C, 3D–3E, Outrider), `docs/02-FEATURES.md`, risk register, and **hosted staging** evidence.  
**Staging baseline (2026-12-12):** frontend + API revision `52baee267303b2d922479c2104d486659fbcc86b` — https://cyberdope-staging.vercel.app  
**Vision (unchanged):** TikTok-style discovery + MySpace-grade identity + faction civilization + Web3-native monetization (USDC on Base) + Guardian/creator AI layers — per `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md`.

**Status legend:** ✅ Complete · ⚠️ Partial · 🔨 Stubbed/UI only · ❌ Not started · 🧪 Behind flag/staging only · 🔴 Broken/hosted issue

**Effort:** XS &lt;1 dev-day · S 1–3 days · M 1–2 weeks · L 2–4 weeks · XL 4+ weeks (one strong full-stack engineer; parallel work reduces calendar time).

**Permanent workstreams (2026-12-14, expanded 2026-12-15):**

| Workstream | Budget | Artifact |
|------------|--------|----------|
| Product design, UX, usability | **~25–30%** ongoing effort | `docs/UX-BACKLOG.md` |
| **Regression prevention** | Every package ships tests + gates | `docs/STAGING-DATA-INTEGRITY-AND-REGRESSION.md`, `scripts/cybot/autonomous-dev-gate.mjs`, hosted + visual Playwright |
| **Staging data integrity** | Non-destructive demo preservation | `deployment/staging/known-good-inventory.json`, `backend/scripts/verify-staging-data-integrity.js`, `GET /api/qa/demo/inventory` |
| **Performance & responsiveness** | Measure cold/warm API + UX loading | `backend/scripts/staging-api-benchmark.js`, `docs/staging-performance/`, feed retry UX |
| Autonomous execution reliability | Enabler for all packages | `docs/ORCHESTRATION-RELIABILITY.md`, `scripts/cybot/` |
| Civilization / Outrider / rewards | Core product | Phases 5b–5f, `REWARDS-ECONOMY-MATRIX.md` |
| GPS territory foundations | Strategic, non-live gameplay | `docs/GPS-TERRITORY-STRATEGIC-WORKSTREAM.md`, `backend/territory/` |

Every **user-facing package** must include UX acceptance criteria, desktop + mobile browser verification, and visual review before completion (see UX backlog template).

---

## 1. Product surfaces (every major route and shell)

| Route / surface | Primary components | Desktop | Mobile | Status | Notes |
|-----------------|-------------------|---------|--------|--------|-------|
| `/` (auth gate) | `AuthPage` | ✅ | ✅ | ✅ | Email/username + password; Coinbase smart-wallet entry present |
| First-run setup | `FirstRunProfileSetup` | ✅ | ✅ | ✅ | After register; seeded QA users skip to app |
| `/feed` | `Feed`, `DesktopFeedWrapper` | ✅ Discover layout (`data-testid=desktop-discovery-feed`) | ✅ Vertical video | ⚠️ | Staging feed often **empty** (image/text QA posts; few videos). Tab: Discover / Friends / Faction |
| `/explore` | `ExplorePage` | ✅ Grid | ✅ | ✅ | Creator/content discovery grid |
| `/factions`, `/factions/:key` | `FactionsPage` | ✅ | ✅ | ✅ | Release B: 20 factions + directory (`docs/release-b/RELEASE-B.md`) |
| `/messages` | `DMSystem`, `DMChat` | ✅ | ✅ | ⚠️ | REST + socket hooks; no typing/presence polish |
| `/profile` (own) | `ProfileGrid`, `ThemeEditor` | ✅ | ✅ | ⚠️ | Legacy holo-deck + studio; Profile V2 modules on **public** `/users/:id` |
| `/users/:username` | `UserProfilePage`, `ProfileV2Modules` | ✅ | ✅ | ✅ | MySpace-style modules, access rules, block, follow |
| `/creator` | `CreatorStudio` | ✅ | ✅ | 🧪 | Release C; testnet tips when `PAYMENT_EXECUTION_ENABLED` |
| `/creators` | `CreatorDiscovery` | ✅ | ✅ | 🧪 | Public creator discovery |
| `/admin` | `AdminDashboard`, `ModerationQueue` | ✅ | ✅ | 🧪 | Owner id + moderator roles; see `PLATFORM-OWNER-ADMIN.md` |
| `/outrider` | `OutriderGlass` | ✅ | 🧪 | 🧪 | Gated `VITE_OUTRIDER_ENABLED`; observer/living-world (`docs/outrider/`) |
| Global overlays | Search, notifications, comments, upload, tip, composer, stories, groups, settings, age/NSFW | Mixed | Mixed | ⚠️ | See feature sections below |

**Retired / explicit 410:** `/api/streams` live streaming (`LiveStream.tsx` legacy UI remains; backend returns 410).

---

## 2. Core feature inventory (by domain)

### 2.1 Authentication and onboarding

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Register / login (JWT, `safeStorage`) | ✅ | — | Yes |
| Session restore + fail-closed invalid token | ✅ | — | Yes |
| Forgot password / email verification | ❌ | M | V2 |
| 2FA | ❌ | L | V2 |
| Age verification (Yoti) | 🔨 | L | V1-gated: **restricted media blocked** until real provider (`docs/release-c/RELEASE-C.md`) |
| Coinbase Smart Wallet on auth | ⚠️ UI | M | V1 optional path |

### 2.2 Feed, Discover, and content

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Discover / Friends / Faction tabs | ✅ | — | Yes |
| Desktop Discover chrome (sidebar, channel framing) | ✅ (`52baee2`) | — | Yes |
| Infinite scroll pagination | ✅ | — | Yes |
| Pull-to-refresh, client feed cache | ❌ | S–M | V2 |
| Video upload (Cloudinary / GridFS) | ⚠️ | M | Yes — **staging credentials unset** (see §7) |
| Post composer (text/image) | ✅ | — | Yes |
| Drafts / scheduling | ⚠️ Creator Studio + composer (staging) | M polish | V1 staging |
| Personal Worlds / Profile Studio | ⚠️ Modules, placement, visualIdentity, collections API (`discover-direct` 2026-12-26) | M | V1 staging preview |
| Stories | ⚠️ UI + routes | M | V2 demo optional |
| Live stream | 🔴 Backend 410 | — | V2 |

### 2.3 Engagement

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Likes | ✅ | — | Yes |
| Comments (flat) | ✅ | — | Yes |
| Comment replies / reactions / sort modes | ❌ | M | V2 |
| Notifications panel | ⚠️ | S | V1 polish |
| Report content + mod queue | ✅ Release C | S | Yes for trust narrative |

### 2.4 Profiles and identity (MySpace layer)

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Profile V2 modules (identity, bio, faction, media, links, top friends, creator summary) | ✅ | — | Yes |
| Profile Studio / theme editor | ✅ | S polish | Yes |
| Module access rules (locked/hidden) | ✅ | — | Yes |
| Top Friends curation | ✅ | — | Yes |
| Follow / friend / block / mute (separate controls) | ✅ | — | Yes |
| Legacy `ProfileGrid` widget layout | ⚠️ Overlaps V2 | M consolidate | V1: show one coherent story |
| HTML/CSS custom code widget | ⚠️ | M hardening (XSS) | V1 limited or V2 |
| Private profile toggle UI | ⚠️ Backend yes | S | V1 nice-to-have |

### 2.5 Social graph and messaging

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Follow / unfollow | ✅ | — | Yes |
| Friends + requests | ✅ | — | Yes |
| DMs (1:1 text) | ✅ | — | Yes |
| Vanishing messages (TTL) | ✅ | — | Yes (buyer story) |
| Read receipts | ✅ | — | Yes |
| Socket real-time delivery | ⚠️ | S–M | V1 polish |
| Group DMs, media in DMs | ❌ | L | V2 |
| Typing / online presence | ❌ | M | V2 |

### 2.6 Factions and civilization (blueprint vs shipped)

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| 20 factions + signup assignment | ✅ | — | Yes |
| Faction directory + destination pages | ✅ Release B | — | Yes |
| Faction feed tab | ✅ | — | Yes |
| Announcements (global / faction) | ✅ | — | Yes |
| **Faction wars, leaderboards, takeovers, fractures** | ❌ Blueprint Tier 4 | XL | **V2** |
| GPS check-ins, territory map | ❌ Tier 6 | XL | **V2** |
| Faction AI battle narration (Beaux broadcasts) | ❌ Tier 7 | XL | **V2** |

### 2.7 Progression (Release 3D / 3E)

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Shadow ledger + projections (backend) | ✅ | — | Internal |
| User-facing `ProgressionPanel` | 🧪 Flags | S enable on staging | V1 **presentation** |
| Faction aggregate contribution on faction pages | 🧪 | S | V1 demo |
| Production worker / live pipeline | ❌ Off staging | L ops | V2 rollout |
| Cosmetics / unlock application | 🔨 Framework only | L | V2 |

Staging flags observed: `VITE_USER_FACING_PROGRESSION_ENABLED=true`, `VITE_PROGRESSION_ROLLOUT_STAGE=4` on API service metadata; worker operations **disabled** on staging per remediation docs.

### 2.8 Outrider (living world + Glass)

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Phase 0 architecture + isolated collections | ✅ | — | Foundation |
| Phase 1 seed (faction agents, Guide, bounded runtime) | 🧪 Staging/dev | M | V1 **observer demo** optional |
| Autonomous model-driven ticks at scale | ❌ | XL | V2 |
| The Glass cross-domain publish | 🔨 Proposals only | L | V2 |
| `OutriderGlass` UI | 🧪 | M polish | V1 teaser |

`OUTRIDER_RUNTIME_ENABLED=false` on staging API per `deployment/staging/media-isolation.json` target manifest.

### 2.9 AI characters and automation

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Beaux Jaxxsun guardian persona (blueprint) | ❌ | XL | V2 |
| Creator AI agents / auto-replies | ❌ | XL | V2 |
| **`/api/ai` caption/bio generation** (Anthropic) | ⚠️ Needs `ANTHROPIC_API_KEY` | S wire + gate | V1 optional demo |
| `AIGenerator` UI | ⚠️ | S | V1 optional |
| Content studio (image/video credits, Replicate/Sora) | ❌ Blueprint Tier 5 | XL | V2 |
| Cross-platform import (YT/TikTok/X) | ❌ Tier 8 | L | V2 |

### 2.10 Web3 and payments

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| MetaMask / wallet connect | ✅ | — | Yes |
| Embedded CDP wallet on login | ⚠️ | M | V1 |
| **TipRouter + USDC Base Sepolia** (Release C) | ✅ Code; 🔨 staging config | M ops | **V1 buyer story** |
| `PAYMENT_EXECUTION_ENABLED` on staging | `false` | S | Enable for demo |
| Subscriptions / PPV recurring | 🔨 UI tiers | L | V2 (same rails) |
| Coinbase Commerce doc path (`03-PAYMENTS.md`) | 📄 Superseded by TipRouter for blueprint | — | Use blueprint USDC |
| Referral tier system | ❌ Blueprint Tier 3 | L | V2 |
| NFT mint / marketplace (Thirdweb) | ❌ Tier 5 | XL | V2 |

Staging `GET /api/tips/contract/status` (2026-12-12): `configured: false`, missing RPC/router/USDC/treasury env — expected until operator wires testnet.

### 2.11 Media and delivery

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Authenticated proxy delivery + `MediaAsset` registry | ✅ Code (`docs/security/MEDIA-STORAGE-AND-DELIVERY.md`) | — | Yes |
| NSFW upload fail-closed / age gate | ✅ Hardened | — | Yes |
| Legacy public Cloudinary URL exposure | ⚠️ Inventory not run | L ops | V1 before restricted launch |
| GridFS path | ✅ | — | Fallback |
| Staging provider credentials | 🔴 Not in direct Render vars | S ops | **V1 blocker for upload demo on staging** |

### 2.12 Admin, trust, and safety

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| Announcements | ✅ | — | Yes |
| Moderation queue + audit | ✅ Release C | S | Yes |
| User admin suspend (non-privileged) | ✅ | — | Yes |
| Analytics dashboard real metrics | 🔨 | M | V2 |
| Full reporting taxonomy | ⚠️ | M | V1 basic |

### 2.13 Groups and community extras

| Item | Status | Effort | V1? |
|------|--------|--------|-----|
| `Groups` UI + `/api/groups` | ⚠️ | M | V2 unless promoted |
| Voice messages | ⚠️ Partial (`VoiceMessage`, route quirks) | M | V2 |

---

## 3. Desktop vs mobile UX

| Area | Desktop | Mobile | Gap / V1 action |
|------|---------|--------|-----------------|
| Discover feed | Dedicated layout, keyboard next/prev video | Full-screen vertical | ✅ Shipped; seed **video** content on staging for visual punch (S) |
| Navigation | Sidebar + labels | Bottom nav + drawer | ✅ Hosted smoke covers both |
| Profile Studio | Full preview | Drawer entry | ✅ E2E coverage in `release-readiness.spec.ts` |
| Modals / density | Comfortable | Touch targets (`btn-touch`) | ⚠️ Occasional duplicate controls (e.g. two MESSAGES buttons — test harness uses `.first()`) |
| Accessibility | Dark theme default | Responsive | ❌ WCAG pass — V2 |
| Performance | Single large bundle | Same | M code-splitting — V2 |

---

## 4. V1 vs V2 scope (buyer-demo lens)

### V1 must demonstrate (sellable story)

1. **Identity:** Faction assignment, Profile V2 + Studio, public `/users/:id`, top friends, access rules.  
2. **Social loop:** Feed tabs, explore, follow/DM, likes/comments, announcements.  
3. **Civilization hook:** Faction directory and faction pages with honest “wars coming” positioning.  
4. **Monetization path:** Creator mode + **one successful testnet USDC tip** on staging (TipRouter configured, execution enabled).  
5. **Trust:** Moderation queue, NSFW/restricted fail-closed, staging/production isolation narrative.  
6. **Optional wow:** Progression panel with real checkpoints; Outrider observer snapshot; AI caption assist.

### V2 (preserve in roadmap, do not cut from vision)

Faction wars / territory / Hall of Fame; referral economics; NFT marketplace; full AI agent economy; Beaux broadcasts; GPS overlords; cross-platform import; subscriptions at scale; production progression workers; autonomous Outrider at scale; live streaming revival.

### Documentation drift to resolve (no product removal)

| Source | Says | Code truth |
|--------|------|------------|
| `README.md` / `03-PAYMENTS.md` | Stripe / Coinbase Commerce | Release C **TipRouter / USDC Base** |
| `02-FEATURES.md` (June 2026) | Block/mute not started | **Shipped** (Release 1A / Profile V2) |
| `02-FEATURES.md` | localStorage critical | **Mitigated** via `utils/safeStorage.ts` (`52baee2`) |
| Blueprint “V1 launch needs Tier 4 wars” | Wars required | Reframe: **buyer V1** = social + identity + testnet tips; wars = V2 |

---

## 5. Technical dependencies

| Dependency | V1 need | Staging state (2026-12-12) |
|------------|---------|----------------------------|
| MongoDB Atlas `cyberdope_staging` | Yes | ✅ `cluster0.7rszmkk.mongodb.net` |
| Render `cyberdope-api-staging` | Yes | ✅ `52baee2`, `NODE_ENV=staging` |
| Vercel `cyberdope-staging` | Yes | ✅ Bundle → **only** `cyberdope-api-staging.onrender.com` |
| Cloudinary **staging** account | Upload + delivery demo | 🔴 **Not attested** on service env (prod uses `dil7610ac`) |
| Base Sepolia RPC + TipRouter deploy | Tips demo | 🔴 Not configured on staging |
| Yoti or replacement | Restricted media | ❌ Disabled by design |
| Anthropic API | AI assist | Optional |
| Playwright isolated + hosted smoke | CI confidence | ✅ Isolated suite; ✅ hosted harness (§6) |

---

## 6. Hosted staging verification (this planning task)

### 6.1 Browser smoke (`e2e/hosted-staging-smoke.spec.ts`)

**Command (credentials via env, never committed):**

```bash
export HOSTED_STAGING_URL=https://cyberdope-staging.vercel.app
export STAGING_LOGIN_EMAIL=…
export STAGING_LOGIN_PASSWORD=…
npx playwright test -c e2e/playwright.hosted-staging.config.ts
```

**Result (2026-12-12):** With Render cold-start **retries=1**, the path **login → feed → explore → faction → Profile V2 public user** passes on **desktop** and **mobile**; mobile-only messages test passes when the API is warm. Without retries, flakes occur on login during API wake — treat **health preflight** as standard (`beforeAll` GET `/api/health` included).

Profile module check uses `qa_review52_faction01` (QA seed `review52`).

### 6.2 Cloudinary / media isolation attestation

| Check | Result |
|-------|--------|
| Production API direct env `CLOUDINARY_CLOUD_NAME` | `dil7610ac` |
| Staging API direct env Cloudinary keys | **Not listed** (no `dil7610ac` on service) |
| Staging post sample URLs | `picsum.photos` (QA seed), **no** `res.cloudinary.com/dil7610ac` |
| Staging frontend JS bundle API origins | **Only** `cyberdope-api-staging.onrender.com`; **no** production API string |
| Staging HTML CSP `connect-src` | **Only** staging API + WSS |
| Authenticated upload probe | Handler reachable (`400` missing file — not 503), implying route mounted; **distinct staging cloud not proven** |
| Inherited Render env-group effective Cloudinary | **Unverified** (API limitation — `docs/security/STAGING-PROGRESSION-CANARY.md`) |
| `deployment/staging/media-isolation.json` | `apply: false`, `BLOCKED_PENDING_PROVIDER_AND_GROUP_ATTESTATION` |

**Conclusion:** **No production Cloudinary cloud name observed on staging frontend or in sampled staging post URLs.** Full media isolation for buyer diligence still requires operator attestation of **dedicated staging Cloudinary credentials** (forbidden: `dil7610ac`) and optional live upload/delivery round-trip on staging.

---

## 7. Known broken / partial on hosted staging

| Issue | Impact | Effort |
|-------|--------|--------|
| Feed lacks compelling **video** posts after QA seed | Weak Discover demo | S content seeding |
| TipRouter / RPC env empty on staging | Tips demo blocked | S ops + M wallet QA |
| Cloudinary staging secrets not on direct service env | Upload may 503 or inherit unknown group | S–M ops |
| `GET /api/posts/discover` | 500 (legacy path); app uses `getForYouFeed` | XS fix or deprecate route |
| Production API / Mongo | Out of scope; production login fragile | Ops |

---

## 8. Prioritized execution order (logical phases)

### Phase 0 — Demo infrastructure (1 week, ops-heavy)

1. Bind **staging-only** Cloudinary; document cloud name; forbid `dil7610ac`.  
2. Configure Base Sepolia + TipRouter on staging; enable `PAYMENT_EXECUTION_ENABLED` with test wallets.  
3. Staging content: QA seed + **video** posts; keep production isolation.  
4. Stabilize hosted smoke in CI (health warm-up, `retries=1`).

### Phase 1 — V1 core polish (2–3 weeks)

1. Feed empty states + error validation (`04-RISKS` feed parsing).  
2. Unify **own profile** story (Profile V2 vs ProfileGrid duplication).  
3. Real-time DM polish (socket reliability, optimistic UI).  
4. Notification delivery for follow/DM (MVP).  
5. Desktop Discover: ensure default tab shows best content.

### Phase 2 — Monetization demo (1–2 weeks)

1. End-to-end tip on staging (UI → intent → wallet → confirm → receipt).  
2. Creator Studio earnings panel with real receipt data.  
3. Clear UI copy: testnet only, no mainnet.

### Phase 3 — Civilization + progression narrative (1–2 weeks)

1. Enable progression panel on staging with seeded checkpoints.  
2. Faction page copy, visuals, and contribution display QA.  
3. Outrider observer demo script (read-only).

### Phase 4 — Trust and buyer diligence (1 week)

1. Run media exposure inventory on **approved** snapshot only.  
2. Moderation + restricted media documentation for data room.  
3. Update stale docs (`02-FEATURES`, `README` payment line) — docs only.

### Phase 5 — V2 epics (post-demo roadmap)

Wars/leaderboards → referrals → NFT → GPS → full AI agents → cross-platform → production progression rollout (`docs/release-3e/CONTROLLED-ROLLOUT.md`).

---

## 9. Reference documents

| Document | Use |
|----------|-----|
| `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md` | Vision and tier ordering |
| `docs/02-FEATURES.md` | Baseline inventory (dates June 2026 — cross-check §2) |
| `docs/release-b/RELEASE-B.md`, `docs/release-c/RELEASE-C.md` | Factions + creator/testnet |
| `docs/release-3d/PROGRESSION-PRODUCT-LAYER.md` | Progression UI rules |
| `docs/outrider/PHASE-1-LIVING-WORLD.md` | AI world boundaries |
| `docs/security/STAGING-REMEDIATION.md`, `MEDIA-STORAGE-AND-DELIVERY.md` | Isolation + media |
| `docs/DEVELOPMENT-WORKFLOW.md`, `docs/STAGING-LOGIN.md` | Environments + QA login |
| `AGENTS.md` | Agent constraints |

---

## 10. Summary metrics (estimated)

| Category | ✅ | ⚠️ | 🔨 | ❌ |
|----------|----|----|----|-----|
| Core social (auth, feed, profiles, DMs, factions) | ~70% buyer path | ~20% polish | ~5% | ~5% |
| Monetization (blueprint-aligned) | Code | Staging config | UI | Referrals/NFT |
| Civilization / AI / wars | Foundations | Outrider/progression | — | Majority of blueprint tiers |

**Buyer-ready V1** is achievable in **~6–10 weeks** of focused product engineering after Phase 0 ops, without removing blueprint features — by **sequencing** wars, NFT, and autonomous agents as V2 while delivering a polished social + identity + testnet tipping demonstration on staging.

---

---

## 11. Development packages (execution log)

| Package | Status | Notes |
|---------|--------|-------|
| Staging demonstration (`cyberdope_v1_demo`) | ✅ Shipped `6f380c5` | QA `POST /api/qa/demo`, 10 videos + 6 images, `qa_review52_primary` preserved |
| **Web3 monetization (V1)** | ✅ Staging validated 2026-12-12 | Recovered Aug 24 TipRouter + Alchemy RPC; live 0.01 USDC E2E on staging; execution **staging-only** |
| **V1 core polish (Phase 1)** | ✅ MVP shipped 2026-12-12 | Notifications (follow/DM + socket), unread badges, own-profile V2 modules, feed/socket polish — see §8 Phase 1 |
| **Phase 2 monetization demo** | ✅ Shipped (staging) | Tip UI + wallet flow, earnings gross/fees/net, tip notifications, hosted E2E tip script |
| **Phase 1 notification preferences** | ✅ MVP | In-app toggles (follow/like/comment/DM/tip), DM notification deep-link to conversation |
| **Phase 3 civilization / progression** | ✅ Shipped (staging) `18b2a05` | Progression panel + demo seeds, faction totals, Outrider seed, QA earnings creator; `docs/PHASE-3-STAGING-DEMO.md` |
| **Platform owner / admin restore** | ✅ Shipped (staging) | Canonical `vz4sheezy` id `69c03c1f…`; owner-only server auth; staging bootstrap; `docs/PLATFORM-OWNER-ADMIN.md` |
| **Phase 4 trust / diligence (docs)** | ✅ Shipped | Data room + offline production-backup inventory (0 risk flags on 20261211 mirror) |
| **Phase 5a civilization standings** | 🚧 Shipped (staging) | `GET /api/factions/civilization/standings`, Factions UI preview; see `docs/PHASE-5-V2-EPICS.md` |

### Web3 monetization package (2026-12-12)

**Delivered in repo:**

- Hash-chained `FinancialAuditEntry` + admin `GET /api/tips/audit/verify`
- Daily tip limits + `PAYMENT_EMERGENCY_FREEZE`; AI routes block financial automation
- Demo creators all `isCreator: true`; `TipSenderHistory` in wallet dropdown
- `docs/MONETIZATION-AND-REWARDS.md`, `docs/security/FINANCIAL-CONTROLS.md`, `docs/STAGING-WEB3-MONETIZATION.md`
- Tests: `backend/tests/financial-audit.test.js`; hosted `e2e/hosted-staging-monetization.spec.ts`

**Staging attestation (2026-12-12):** Reused contract `0x75166fff…`, dedicated Alchemy RPC from recovered `.secrets/base-sepolia.env`, `npm run staging:web3:e2e` confirmed tx on chain 84532; tipper retains testnet USDC for follow-on runs.

**Permanent V1 workstreams (do not defer):**

- **Rewards economy:** boundary doc `docs/MONETIZATION-AND-REWARDS.md`; referral tiers remain V2; progression ≠ payments
- **Post-quantum / financial security:** `docs/security/FINANCIAL-CONTROLS.md` — crypto-agility pins, audit chain, AI financial deny, emergency freeze

**Next development package:** **Phase 5b — Faction war season scaffolding** (rules + season document, no combat) per `docs/PHASE-5-V2-EPICS.md`; then referrals (5c).

**Phase 3 (2026-12-13):** `POST /api/qa/progression-demo`, `POST /api/qa/earnings-creator`, `staging-demo-v1` checkpoints with `dataSource: staging_demonstration`, Render `staging:product:env`, Vercel Vite flags for panel + Outrider nav, `docs/PHASE-3-STAGING-DEMO.md`, browser-wallet operator notes in `STAGING-WEB3-MONETIZATION.md`.

---

*Generated during infrastructure-to-product transition planning. Staging Web3 ops require operator secrets; production untouched.*