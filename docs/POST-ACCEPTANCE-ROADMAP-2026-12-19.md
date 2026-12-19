# Post–owner-acceptance development roadmap

**Read-only audit** against `docs/CYBERDOPE-V1-ROADMAP.md`, blueprint summaries, rewards/faction/Outrider packages, Drips spec, GPS strategic doc, and security canary.  
**Baseline for OAT:** `docs/BUYER-DEMO-BASELINE.md` · **Checkpoint `4dcf2bb`**.

**Constraint for this phase:** No major new features or UI redesign until owner feedback. Staging stability and regression gates preserved. No production changes, paid inference, or financial activation.

---

## Readiness tiers (definitions)

| Tier | Meaning | Current posture |
|------|---------|-----------------|
| **Buyer-demo ready** | Credible hosted staging walkthrough; honest positioning; testnet/isolated economics | **Achieved** for identity, social loop, civilization narrative, progression presentation, Outrider observer, **Drips P0**, demo media feed |
| **Polished V1 ready** | Sellable MVP with tip execution attested, media upload path proven, consistent UX, CI/hosted gates routine | **Not achieved** — ops gaps (tips env, Cloudinary attestation), UX backlog, partial AI wallet |
| **Public production launch** | Production isolation certified, age verification vendor, financial controls live, progression worker rollout, scale/SLOs | **Out of scope** this cycle — see `docs/PRODUCTION-ACTIVATION-BLOCKERS.md` |

---

## Spec reconciliation by domain

Legend: **Done** = demonstrable on staging · **Partial** = shipped with gaps · **Deferred** = strategic/V2, code may exist · **Missing** = not implemented

### Authentication and onboarding

| Requirement | Status | Notes |
|-------------|--------|-------|
| Register / login / session | **Done** | JWT + `safeStorage` |
| Zodiac → faction assignment | **Done** | Hosted onboarding journey green |
| Independent (no faction) path | **Done** | |
| Age verification (Yoti) | **Partial** | Fail-closed NSFW; no production provider |
| Forgot password / 2FA | **Deferred** | V2 |
| Coinbase Smart Wallet on auth | **Partial** | UI paths exist |

### Feed, Discover, content, **Drips**

| Requirement | Status | Notes |
|-------------|--------|-------|
| Discover / Friends / Faction tabs | **Done** | Desktop chrome shipped |
| Media-first For You (demo) | **Done** | `discoverFeedCuration` + demo seed; QA text deprioritized, not deleted |
| Post composer text/image | **Done** | |
| **Drips** tap-to-reveal, 8 families | **Done** | Staging flag only |
| Catalog + entitlement + profile default | **Done** | Theme Editor + composer |
| **Memories** / replay ledger | **Missing** | Spec only |
| Drip marketplace / purchases | **Deferred** | Explicitly not started |
| Pull-to-refresh / drafts / live | **Deferred** | Stories UI partial |
| Video upload (Cloudinary staging) | **Partial** | Demo uses picsum/sample video URLs |

### Engagement and trust

| Requirement | Status | Notes |
|-------------|--------|-------|
| Likes, comments, report | **Done** | |
| Notifications | **Partial** | Panel shipped; polish backlog |
| Moderation / Release C | **Done** | Staging demo posture |

### Profiles and customization

| Requirement | Status | Notes |
|-------------|--------|-------|
| Profile V2 + Studio | **Done** | Modules, access rules, themes |
| Progression cosmetics in Studio | **Done** | Earned-only enforcement |
| Default Drip in Studio | **Done** | `4dcf2bb` era |
| ProfileGrid vs V2 duplication | **Partial** | UX-001 class — consolidate narrative |

### Social graph and messaging

| Requirement | Status | Notes |
|-------------|--------|-------|
| Follow, friends, DMs, TTL, read receipts | **Done** | |
| Real-time sockets | **Partial** | |
| Typing / presence / group DM | **Missing** | V2 |

### Factions and civilization

| Requirement | Status | Notes |
|-------------|--------|-------|
| 20 factions, pages, feeds, announcements | **Done** | |
| Season calendar / standings (non-combat) | **Done** | |
| Objectives, recruitment, AI mirrors | **Done** | Demo depth verified |
| Faction wars / combat | **Deferred** | Blueprint Tier 4 |
| **GPS** check-ins / territory map | **Deferred** | `docs/GPS-TERRITORY-STRATEGIC-WORKSTREAM.md`; weight 0 |
| Beaux war broadcasts | **Deferred** | Tier 7 |

### Progression and rewards

| Requirement | Status | Notes |
|-------------|--------|-------|
| Participation ledger + first signal | **Done** | `staging:rewards:verify` |
| User-facing panel + faction contribution | **Done** | Staging flags on |
| Live worker on production | **Deferred** | Staging ops enabled per live progression doc |
| Referral **payouts** | **Missing** | Attribution only |
| Cosmetics framework → full V1 matrix | **Partial** | Core unlocks + Studio; not every blueprint tier |

### Outrider and AI civilization

| Requirement | Status | Notes |
|-------------|--------|-------|
| Phase 0/1 seed, observer, Glass UI | **Done** | Deterministic provider |
| Scheduler + civilization feed bridge | **Done** | Gates green |
| `staging:outrider:bonds:reconcile` | **Partial** | **Fails** on legacy `mentor_alliance` enum in DB — civilization verify passes without it |
| Autonomous model ticks at scale | **Deferred** | |
| Paid inference / Beaux / creator agents | **Deferred** | Forbidden on staging |
| `/api/ai` caption assist | **Partial** | Needs key + policy |

### Creator monetization (Web3)

| Requirement | Status | Notes |
|-------------|--------|-------|
| Wallet connect + TipModal UI | **Done** | |
| TipRouter Base Sepolia code | **Done** | |
| **Payment execution on staging** | **Gated off** | By policy this cycle |
| Subscriptions / PPV recurring | **Partial** | UI tiers |
| NFT marketplace | **Deferred** | Epic 5d archived |

### Media, security, infrastructure

| Requirement | Status | Notes |
|-------------|--------|-------|
| Proxy delivery + `MediaAsset` | **Done** | Code |
| Staging Cloudinary isolation attested | **Partial** | Operator attestation open |
| CSP / production API bleed in CSP | **Partial** | Canary docs |
| Render hibernate | **Operational** | Wake scripts, not a code defect |

---

## Visual consistency and product quality (read-only)

| Issue | Severity | Post-acceptance action |
|-------|----------|------------------------|
| Discover empty / non-media states | Medium | Owner may request copy + seed density only |
| Mobile vs desktop nav parity | Medium | `docs/UX-BACKLOG.md` UX-002 |
| Touch targets / a11y pass | Medium | UX-020; Drips keyboard path exists |
| Profile V2 vs legacy grid story | Medium | Consolidate after owner direction |
| Feed warm API ~1–2.6s | Low–Med | Indexes/projections — no UI change |
| Bond reconcile script noise | Low | Data migration or enum alias — **after** OAT |

---

## Prioritized roadmap (after owner feedback)

Estimates are **engineering hours**, single full-stack developer, staging-first. Ranges assume owner decisions captured from OAT.

### P0 — OAT feedback hotfix window (8–16h)

- Address owner P0/P1 bugs only (no new epics).
- Re-run full regression bundle; refresh screenshots if UI touched.
- Optional: fix `mentor_alliance` bond reconcile (2–4h).

### P1 — Polished V1 buyer story (40–70h)

- Unify profile surfaces and empty states (12–20h).
- Mobile UX + touch pass on Discover/Explore/DM (10–16h).
- Feed performance: DB/query trim, warm SLO ≤2s median (8–14h).
- TipRouter staging attestation **or** documented “execution off” diligence pack (6–12h).
- Cloudinary staging credential proof + one upload round-trip (6–10h).

### P2 — V1 feature completeness (80–140h)

- Notifications polish, socket hardening (16–24h).
- Stories decision: cut, demo, or V2 (0–40h).
- AI caption assist gated demo (8–12h).
- Progression: remaining cosmetics + panel copy (20–30h).
- Comment threading / sort (V2 or scoped, 24–40h).

### P3 — Strategic (deferred; do not start without promotion)

| Epic | Est. | Doc |
|------|------|-----|
| Faction wars / combat | 120–200h+ | Blueprint Tier 4 |
| Referral payouts | 40–80h | Tier 3 |
| NFT / Thirdweb marketplace | 80–120h | Epic 5d archived |
| **GPS** territory gameplay | 80–100h+ pre-gameplay | `GPS-TERRITORY-STRATEGIC-WORKSTREAM.md` |
| Memories + Drip purchases + Studio | 80–160h+ | `DRIPS-AND-MEMORIES-SPEC.md` |
| Production progression rollout | Ops-heavy | `release-3e/CONTROLLED-ROLLOUT.md` |
| Paid Outrider inference fleet | XL | Forbidden until spend approval |

---

## Genuine blockers (not solved by more UI work)

1. **Owner sign-off** — scope lock until OAT completes.  
2. **Render free tier** — intermittent 503; mitigated, not eliminated without spend.  
3. **Production financial / age / CSP certification** — documented, not staging work.  
4. **`staging:outrider:bonds:reconcile`** — invalid legacy relationship `kind` in staging DB.  
5. **API SHA drift** on docs-only FE commits — benign for OAT; pin API deploy when backend changes.

---

## Hours summary

| Phase | Estimate |
|-------|----------|
| This audit + baseline documentation | **~1.5h** |
| Cumulative buyer-demo / Drips track (project) | **~20–23h** |
| P0 post-feedback | **8–16h** |
| P1 polished V1 | **40–70h** |
| P2 V1 completeness | **80–140h** |
| Strategic epics | **300h+** combined (parallel roadmap, not one sprint) |

---

## Owner instructions (during OAT)

1. Use `docs/OWNER-ACCEPTANCE-TESTING-STAGING.md` as the script.  
2. Record issues by **surface + expected vs actual**; avoid solutioning in the same pass.  
3. Engineering waits on **P0/P1 list** before P1 roadmap execution.

**Related:** `docs/BUYER-READINESS-AUDIT-DRIPS-2026-12-18.md`, `docs/STAGING-ROADMAP-RECONCILIATION.md` (historical; superseded for gates by `BUYER-DEMO-BASELINE.md`).