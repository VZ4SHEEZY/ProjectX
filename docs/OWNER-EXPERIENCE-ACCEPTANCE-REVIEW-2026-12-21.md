# Owner experience acceptance review — staging (2026-12-21)

**Branch:** `discover-direct` · **Staging FE:** `0c690b7`+ (opt-in mobile nav RC) · **Staging API:** `2dd4b5f` (FE-only deltas; no API code changes in this arc)  
**Staging FE:** https://cyberdope-staging.vercel.app  
**Staging API:** https://cyberdope-api-staging.onrender.com  
**Credentials for QA walks:** permanent **review52** via `~/.local/state/cybot/staging-credentials/review52-20261211.json` (never commit; load with `npm run test:e2e:hosted-staging` / `npm run staging:capture`).  
**Scope:** Experience-preview acceptance only — **no global promotion** of `/experience-preview` until explicit owner sign-off. No production changes, credential changes, or paid inference.

---

## 1. Staging surfaces (direct links)

| Surface | URL | Notes |
|--------|-----|--------|
| **Experience hub** | [/experience-preview](https://cyberdope-staging.vercel.app/experience-preview) | Matrix OS entry; classic `/feed` unchanged |
| **Experience Discover** | [/experience-preview/discover](https://cyberdope-staging.vercel.app/experience-preview/discover) | Media-first feed, phosphor chrome |
| **Experience Explore** | [/experience-preview/explore](https://cyberdope-staging.vercel.app/experience-preview/explore) | Broadcast / archive channel |
| **Personal World (preview)** | [/experience-preview/profile](https://cyberdope-staging.vercel.app/experience-preview/profile) | MySpace-style modules + terminal skin option |
| **Mobile opt-in bridge** | Hub hint (mobile) → Settings ⚙️ → **Appearance** → **Experience OS nav (mobile)** | Classic `/feed` stays default; bottom **WORLD** + menu **CREATOR STUDIO** route into preview when toggled on |
| **Creator (preview)** | [/experience-preview/creator](https://cyberdope-staging.vercel.app/experience-preview/creator) | Studio embedded in preview shell |
| **Worlds showcase** | [/experience-preview/worlds](https://cyberdope-staging.vercel.app/experience-preview/worlds) | Example Personal Worlds |
| **Organic Drip lab** | [/experience-preview/drip-lab](https://cyberdope-staging.vercel.app/experience-preview/drip-lab) | Procedural Drips (preview-only) |
| **Classic feed** | [/feed](https://cyberdope-staging.vercel.app/feed) | Default production-style routes |
| **Messages** | [/messages](https://cyberdope-staging.vercel.app/messages) | Full-screen mobile inbox; back returns to preview when entered from preview |
| **Notifications** | Bell on classic header **and** experience-preview header | Same `NotificationPanel` behavior |
| **Settings (preview)** | Gear on experience-preview header | Opens Settings overlay (Appearance opt-in without leaving preview) |
| **Factions** | [/factions](https://cyberdope-staging.vercel.app/factions) | Civilization preview; combat off |
| **Outrider** | [/outrider](https://cyberdope-staging.vercel.app/outrider) | Observer glass; staging quiet gate |
| **Rewards / progression** | [/profile](https://cyberdope-staging.vercel.app/profile) | Participation ledger, cosmetics |
| **Creator Studio (classic)** | [/creator](https://cyberdope-staging.vercel.app/creator) | Archive ↔ publish, collections scheduling |
| **Admin** | [/admin](https://cyberdope-staging.vercel.app/admin) | Platform owner only — unchanged |

Operator gates (run before or after walks):

```bash
npm run staging:revision:check
npm run staging:integrity:verify      # gaps: [] at 2dd4b5f
npm run staging:rewards:verify
npm run staging:profile:access-e2e    # 9-account matrix (review52 loader)
```

---

## 2. Fresh screenshots (hosted, review52)

Captured via `npm run staging:capture` (credentials from review52 file, not shell env).

| Set | Path | Contents |
|-----|------|----------|
| **Mobile design milestone** | `docs/screenshots/mobile-design-2026-12-21/` | Desktop + mobile: discover, explore, personal-world, creator, messages, factions, profile-rewards, outrider, classic-feed (18 PNGs) |
| **Experience preview** | `docs/screenshots/experience-overhaul/after/` | Hub + discover + explore + profile (desktop + mobile) |
| **Personal Worlds** | `docs/screenshots/personal-worlds/` | Profile world, worlds gallery, creator studio (mobile-hosted full-page) |

**Auth note:** Raw `STAGING_LOGIN_*` in the shell caused login failures during earlier ad-hoc Playwright runs. Always use `backend/scripts/run-hosted-staging-capture.js` or `run-hosted-staging-e2e.js`, which load review52 securely.

---

## 3. Recommended walkthrough sequence

### A — Newly registered user

1. [/](https://cyberdope-staging.vercel.app/) → **INITIALIZE** → disposable email → zodiac / independent → profile setup.  
2. Land on **EXPLORE** onboarding feed; confirm Matrix intro and green phosphor identity.  
3. Optional: open [/experience-preview](https://cyberdope-staging.vercel.app/experience-preview) — compare OS shell vs classic.

### B — Regular social member (review52)

1. Login → [/experience-preview/discover](https://cyberdope-staging.vercel.app/experience-preview/discover).  
2. **Inbox** (mobile dock) or **Messages** (desktop aux) → [/messages](https://cyberdope-staging.vercel.app/messages) → close → **returns to preview route** (session return path).  
3. **Notifications** bell on preview → open DM / faction / post deep links.  
4. **Factions** → directory + standings; **Outrider** → glass UI.  
5. Classic [/feed](https://cyberdope-staging.vercel.app/feed) via **Classic** link — confirm no dead-end when returning from messages.

### C — Creator

1. [/experience-preview/creator](https://cyberdope-staging.vercel.app/experience-preview/creator) or [/creator](https://cyberdope-staging.vercel.app/creator).  
2. Quick edit, archive ↔ publish, collection scheduling (worker on API).  
3. Composer with Drip picker; restricted media flows per staging policy.

### D — Subscriber / monetization (staging-safe)

1. Profile tiers UI — checkout **not** activated; copy states billing unavailable.  
2. Tip modal — Base Sepolia staging only; subject to freeze flags.

---

## 4. Existing functionality preserved

- Matrix-green introduction, emojis, organic Drips (preview routes + lab), highly customizable Personal Worlds / ThemeEditor.  
- Zodiac factions + **Independent** path; rewards via participation, not checkout.  
- Outrider civilization checks (`staging:outrider:civilization:verify` in rewards bundle).  
- Administrator / platform-owner authorization unchanged — **no credential modifications** this session.

---

## 5. Known limitations (unchanged)

- Financial execution, NFT marketplace, and production Drips flag rollout remain **out of scope** for this acceptance cycle.  
- Render API cold start (30–90s) can surface “RETRY CONNECTION” during long screenshot batches — gates use wake helpers.  
- Experience-preview is **opt-in URL**; classic routes remain default for all deep links except explicit `/experience-preview/*`.  
- Factions / Outrider on mobile preview: reachable via aux nav and messages close-return; not duplicated on bottom dock (by design — five-slot dock).

---

## 6. Outstanding design decisions (owner)

1. **Global default route** after login: classic `/feed` vs `/experience-preview/discover`.  
2. **Promote** `presentation=experience-v2` onto classic `/feed` and `/explore` without URL change.  
3. **Organic Drips on classic feed** vs preview-only.  
4. **Faction reveal / registration** reskin to match experience OS.  
5. **Mobile dock** — add Factions/Outrider vs keep aux-only.

Canonical aesthetic: `docs/CYBERDOPE-CREATIVE-DIRECTION.md`.

---

## 7. Proposed experience-preview promotion plan (after approval)

1. **Phase 0 (now):** Staging-only `/experience-preview/*`; classic default; owner review using this document.  
2. **Phase 1:** Feature flag `VITE_EXPERIENCE_PREVIEW_DEFAULT` for staging → small beta group.  
3. **Phase 2:** Production opt-in banner “Try the new OS” linking to preview; metrics on return-path usage.  
4. **Phase 3:** Owner-approved flip of default landing to preview; keep **Classic** escape hatch 90 days.  
5. **Phase 4:** Merge `experience-v2.css` tokens into global shell; retire duplicate chrome.

**Do not execute Phase 1+ until owner explicitly approves.**

---

## 8. Rollback procedure

| Layer | Action |
|-------|--------|
| **Frontend** | Redeploy previous Vercel promotion (git revert on `discover-direct` or prior SHA); `staging:revision:check` must match intended SHA. |
| **API** | Render rollback to previous deploy; verify `build-meta` / health + `staging:integrity:verify`. |
| **Routing** | Remove or 302 `/experience-preview` routes in `App.tsx` / router if emergency — classic routes unaffected. |
| **Flags** | Disable any `VITE_*` experience flags in Vercel env; rebuild. |
| **Data** | No destructive migrations in this release — rollback is deploy-only. |

---

## 9. CI & verification status (this session)

| Check | Result |
|-------|--------|
| **GitHub run 50776538551** (`2dd4b5f`) | Failed **Isolated Playwright E2E** — `release-b-factions` headings out of date (`CyberDope Factions` → `Factions`, Outrider title). **Fixed** in working tree. |
| **Hosted screenshot auth** | Diagnosed: use review52 loader, not bare env passwords. |
| **Backend** | **394/394** at `2dd4b5f` (re-confirmed in session). |
| **staging:revision:check** | FE/API = `2dd4b5f`, features OK. |
| **staging:integrity:verify** | `gaps: []`. |
| **Fresh screenshots** | 18 + experience-overhaul + personal-worlds PNGs committed with this delivery. |
| **Isolated E2E (`5953375`)** | GitHub run [50788740913](https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50788740913) **success**. |
| **Profile access matrix** | **9/9** hosted (`staging:profile:access-e2e`). |
| **Rewards / Outrider bundle** | `staging:rewards:verify` **ok** (this session). |

---

## 10. Session engineering time (cumulative)

| Block | Hours (approx.) |
|-------|------------------|
| Prior mobile/studio/CI (`2dd4b5f` and earlier) | 8–9 |
| This acceptance session (nav return path, notifications on preview, CI diagnosis, hosted captures, owner package) | 3–4 |
| **Total to date (experience acceptance arc)** | **~11–13** |

---

*End of owner review package — staging remains on experience-preview sandbox until owner approval for promotion.*