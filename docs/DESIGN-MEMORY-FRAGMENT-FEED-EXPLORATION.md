# Memory-inspired media presentation (creative exploration)

**Status:** Superseded for architecture by **`docs/DRIPS-AND-MEMORIES-SPEC.md`**. Staging prototype lives behind `VITE_DRIPS_MEMORIES_ENABLED` (staging only).

**Legacy note:** Feasibility & interaction design — does **not** replace the functional Discover/Explore feed.  
**Identity constraint:** Preserve cyber-noir grid, `#39FF14` signal green, and dystopian-OS typography; this layer adds *meaning*, not a new skin.

## Concept

Unviewed or partially recalled content appears as **abstract memory fragments** rather than full thumbnails:

- **Fragments:** Irregular polygons, glass shards, or clipped “data strips” with dominant hue sampled from the real asset (blurred hash), not the literal image.
- **Drips:** Slow vertical bleed animations suggesting incomplete retrieval from Outrider/memory graph.
- **Reveal:** First full viewport play or tap runs a **resolve** animation (fragment lattice → full media) and marks view state server-side (`ContentView` / existing view tracking).

Viewed items return to normal Discover density; fragments are **stateful**, not a permanent art mode.

## User goals

| Goal | Design response |
|------|-----------------|
| Feel futuristic, not generic | Motion + shape language tied to faction tint and progression tier |
| Avoid hiding paywalled/NSFW rules | Fragment does not bypass `canViewPost`; locked posts stay locked with explicit affordance |
| Performance | Fragment is CSS/SVG + optional 32px blur hash; no extra full-res decode until reveal |
| Accessibility | `prefers-reduced-motion`: cross-fade only; alt text from post title |

## Interaction sketch

1. **Feed card (unviewed):** Fragment canvas, subtle pulse, kicker “UNRECALLED”.
2. **Hover/focus (desktop):** Peek increases edge glow; no full media without commit.
3. **Activate:** Resolve animation (~400ms), then standard video/image player.
4. **Re-entry:** Normal thumbnail; optional faint “recalled” chip for 24h.

## Technical feasibility (staging)

| Piece | Exists today | Gap |
|-------|----------------|-----|
| View tracking | `ContentView` model | Batch “hasViewed” on feed projection |
| Thumbnail | `thumbnailUrl` / `mediaUrl` | Optional blur-hash field or client-side tiny fetch |
| Discover layout | `Feed.tsx`, `DesktopFeedWrapper` | Feature flag `memoryFragmentsPreview` (default off) |
| Outrider narrative | Civilization feed | Optional copy link “memory pulled from Outrider graph” |

**Risk:** Extra layout shift if fragment aspect ratios differ from video — mitigate with fixed 9:16 frame and inner `object-fit`.

## Roadmap placement

- **Phase:** V1 Core Polish **Phase 2** (after sub-2s warm feed and buyer demo gallery complete).
- **Estimate:** 8–14h prototype behind flag; +4h QA on mobile Safari.
- **Non-goals:** NFT gating, production rollout, replacing Explore grid.

## Success criteria (prototype)

- [ ] Flag off = pixel-identical feed behavior.
- [ ] Flag on = unviewed posts show fragment; viewed posts unchanged.
- [ ] No regression on `staging:rewards:verify` or onboarding gates.
- [ ] Lighthouse CLS delta &lt; 0.05 on Discover.