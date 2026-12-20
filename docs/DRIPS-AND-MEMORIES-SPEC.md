# Drips & Memories — canonical product specification

**Status:** Architecture + **staging prototype** (automatic Drips only).  
**Production:** `VITE_DRIPS_MEMORIES_ENABLED` unset/false — feed behavior unchanged.  
**Financial:** No purchases, NFTs, tips-for-drips, or marketplace activation in this phase.

## 1. Product intent

CyberDope treats published media as **signals pulled through memory**. Before the viewer receives full media, each item may be represented by a **Drip**: a distinct abstract form (shards, bleeds, lattices, rings) that is:

- **Unique per content item** in the feed (no copy-paste shapes row-to-row).
- **Stable across sessions** for that item (same `contentId` + style resolution → same Drip).
- **Separate from viewer history** (recall state does not re-roll geometry).
- **Separate from underlying bytes** (Drip is a presentation layer; CDN URL unchanged).

Smooth **resolve** transitions expose the real video/image when the item is active and access checks pass.

## 2. Layering model

```
┌─────────────────────────────────────┐
│  Drip presentation (SVG / motion)   │  ← catalog, entitlements, presets
├─────────────────────────────────────┤
│  Media delivery (video/image)       │  ← existing SecureMedia / posts API
├─────────────────────────────────────┤
│  Access policy (NSFW, PPV, block)   │  ← unchanged canViewPost
└─────────────────────────────────────┘
```

**Viewer history** (`ContentView`, engagement) informs analytics and future “recalled” UX but **must not** change Drip identity in v1.

## 3. Staging prototype (shipped scope)

**P1 (2026-12-18):** Tap-to-reveal on Discover/Explore; `GET /api/drip/catalog`; `Post.dripStyleId` + `ProfileLayout.dripCosmetics.defaultDripStyleId` with server authorization; Post Composer style picker; progression-mapped earned families (no purchases).

| Capability | Behavior |
|------------|----------|
| Flag | `VITE_DRIPS_MEMORIES_ENABLED=true` **only** when `VITE_DEPLOYMENT_ENV=staging` |
| Assignment | Automatic: `deriveDripDescriptor({ contentId, mediaFingerprint, factionKey })` |
| Variation | 8 effect families; seeded PRNG; hues biased by media fingerprint |
| Reveal | ~420ms cross-fade when slide active; reduced-motion ~80ms |
| Performance | SVG catalog + staging organic Canvas tier (`DripView`); media decode deferred until reveal; visibility/GPU slot gates |
| Desktop rail | `DripThumbnail` replaces static thumb when flag on |

**Code map:** `utils/drip/*`, `components/drip/*`, `VideoPlayer` + `DesktopFeedWrapper`.

## 4. Future architecture (not activated)

### 4.1 Style catalog & collections

- **`DripStyleCatalog`**: versioned entries `{ id, familyId, params, tier, entitlementRequired }`.
- **Collections**: bundles (faction season, achievement set, premium pack).
- **Resolution order** (deterministic): `post.dripStyleOverride` → `creator.dripPreset` → `faction.defaultDripStyle` → automatic procedural.

### 4.2 Creator tools

| Feature | Storage (future) | Notes |
|---------|------------------|-------|
| Creator-selected default | `User.dripPresetId` | Applies to new posts unless overridden |
| Per-post override | `Post.dripStyleId` + `Post.dripParams` | Changing override changes Drip; `contentId` stable |
| Saved presets | `DripPreset` collection | Up to N slots by progression tier |
| **Drip Studio** | Editor UI | Parametric tuning with live preview; export to preset |
| **Designer marketplace** | Curated third-party styles | Review + rev-share; separate from faction achievements |

### 4.3 Faction & progression

- **Faction packs**: cosmetic-only palettes and silhouettes; tied to `factionKey`, not combat.
- **Progression unlocks**: extend `PROGRESSION_UNLOCK_CATALOG` with `type: 'drip_style'` — **same participation ledger**, no parallel XP.
- **Achievements / seasonal**: time-boxed catalog ids; server enforces via `authorizeDripCosmetics` mirroring `authorizeProgressionCosmetics`.

### 4.4 Premium cosmetics (roadmap only)

- **Purchased drip styles** use the **monetization / receipt** lane (`Tip`, future cosmetic SKU), **not** progression level.
- UI must **label** earned vs purchased (e.g. “Legend Mark” vs “Neon Pack — purchased”).
- **No NFT gating** in V1; optional off-chain receipt hash only.
- **No activation** until financial controls + staging tip/commerce demo explicitly include cosmetics.

### 4.5 Entitlements integration (rewards architecture)

```text
Participation progression → progressionUnlockCatalog → drip_style unlock ids
Purchased cosmetics      → payment receipt / cosmetic entitlement collection
Faction achievements     → achievement drip collection ids
Automatic (default)      → deriveDripDescriptor when no entitled style applies
```

Server save paths (future): strip unauthorized `dripStyleId` on `PUT /api/posts/:id` like progression cosmetics on profile save.

**Purchased ≠ earned:** distinct entitlement sources; mutual exclusivity on badges that imply status (e.g. apex signature cannot be bought).

## 5. Monetization roadmap (documentation only)

| Phase | Deliverable | Activation |
|-------|-------------|------------|
| **P0** (now) | Automatic diverse Drips on staging | Flag on staging FE only |
| **P1** | Catalog + creator preset picker | Staging; no checkout |
| **P2** | Progression-gated styles in Studio | `staging:rewards:verify` gate extended |
| **P3** | Premium packs (testnet receipt) | Requires existing tip/commerce controls |
| **P4** | Drip Studio + marketplace | Trust review, designer onboarding |

## 6. Non-goals (this package)

- Replacing Explore grid with Drip-only browsing.
- Using Drips to bypass paywalls or NSFW gates.
- Production enablement without operator sign-off.
- New progression currencies or duplicate unlock ledgers.

## 7. Regression & isolation

- Flag off: **byte-identical** feed media path (shell passthrough).
- `staging:rewards:verify`, onboarding, and financial isolation unchanged.
- No backend schema migrations in P0 prototype.

## 8. Related documents

- `docs/DESIGN-MEMORY-FRAGMENT-FEED-EXPLORATION.md` — early exploration (superseded by this spec for architecture).
- `docs/REWARDS-CUSTOMIZATION-INVENTORY.md` — progression cosmetics authority.
- `docs/MONETIZATION-AND-REWARDS.md` — tips vs participation vs future cosmetic SKUs.