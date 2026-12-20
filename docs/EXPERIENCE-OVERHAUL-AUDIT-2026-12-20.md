# Experience overhaul — visual audit & session 1

**Checkpoint in:** `3810802` · **Preview shipped:** `8e79824` on staging FE (phosphor OS pass)  
**CI:** https://github.com/VZ4SHEEZY/ProjectX/actions/runs/50601835144  
**Estimate budget:** 52–82h initial · **Session 1:** ~6h · **Session 2:** ~5h (phosphor retune, OS components, content-first discover/explore, terminal profile, drip artifacts)

## Current weaknesses (classic UI @ staging)

| Area | Issue | Severity |
|------|--------|----------|
| Global | Green grid + scanlines + glitch logo read as generic cyberpunk | High |
| Typography | Share Tech Mono for all UI; weak hierarchy | High |
| Navigation | CREATE duplicates messages highlight; 8+ desktop labels; mobile hamburger silo | High |
| Discover | Tab row + welcome banner + feed = stacked chrome; rectangular rails | Medium |
| Explore | Dense filter chrome; civilization blocks feel bolted on | Medium |
| Profiles | ProfileGrid sparkle trail + neon widgets fight “premium” | Medium |
| Drips | Strong tech; preview CSS softens frame, organic art still evolving | Medium |
| Onboarding | Functional but not cinematic faction reveal | Medium |

**Before screenshots:** `docs/screenshots/experience-overhaul/before/` (hosted capture 2026-12-20).

## Creative direction

**Canonical (owner-approved 2026-12-20):** `docs/CYBERDOPE-CREATIVE-DIRECTION.md` — 1984 Mac × Matrix × Blade Runner × dieselpunk OS; preserve green phosphor brand; Drips as digital memories; profiles as terminals; factions as cultural/industrial identities.

*Session 1 preview (`/experience-preview`) used interim gold-accent tokens; retune to canonical phosphor + industrial palette in next implementation pass.*

## Journey improvements (preview)

- Single preview nav: Discover / Explore / You + outbound Factions & Outrider
- Hub explains compare path (classic vs preview)
- Profile preview surfaces progression + ledger above customize CTA

## Implemented prototypes (staging)

| URL | Content |
|-----|---------|
| https://cyberdope-staging.vercel.app/experience-preview | Owner hub |
| …/experience-preview/discover | Live Discover feed in v2 chrome |
| …/experience-preview/explore | Live Explore + Drips |
| …/experience-preview/profile | Hero + progression + participation |

Classic UI unchanged at `/feed`, `/explore`, `/profile`.

## Remaining work (revised)

| Phase | Hours |
|-------|-------|
| Faction reveal + registration reskin | 8–12 |
| Platform-wide nav replace + create FAB | 10–14 |
| Explore / factions / Outrider reskin | 14–20 |
| Messages, notifications, creator studio | 10–16 |
| Drip organic pass + profile collectible UX | 8–12 |
| Design system in `index.css` promotion | 6–10 |
| **Remaining after session 2** | **~41–71** |

NFT, GPS, Memories purchases, marketplace: **out of scope** (strategic docs only).

## Blockers

- Owner pick of creative direction after preview review
- Full FE promote requires regression + screenshot refresh
- Render hibernate (operational, unchanged)

## Verification (post-deploy)

Run standard bundle: `staging:revision:check`, `staging:rewards:verify`, `staging:demo:additive`, `staging:integrity:verify`, `staging:outrider:civilization:verify`.