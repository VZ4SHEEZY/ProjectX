# Organic Drip rendering (staging prototype)

**Checkpoint:** after `8e79824` / `c572cd2` · **Scope:** staging only, experience preview + drip lab — not promoted on classic `/feed` globally.

## Technology choice

| Approach | Role on mobile |
|----------|----------------|
| **Canvas 2D metaballs** | Primary organic renderer — radial-gradient blobs, ferrofluid spikes, bio breathing |
| **SVG catalog (`DripCanvas`)** | Fallback: reduced motion, low tier, classic `/feed` when `organic=false` |
| **WebGL shaders** | Evaluated; deferred — Canvas hit 45–60fps targets in desktop emulation without extra deps |
| **SVG filters** | Retained on legacy eight-family catalog |

**Rationale:** iPhone Safari and Android Chrome both handle compact 2D canvas loops with capped DPR better than multi-context WebGL feeds. GPU budget limits simultaneous organic animators to **3**.

## Priority visual families

Six signature looks map from existing **catalog `dripStyleId`** values (no new entitlement ids):

| Organic visual | Catalog ids routed |
|----------------|-------------------|
| Liquid Lava | `vertical_bleed`, `drip_cascade` |
| Liquid Mercury | `signal_rings`, `arc_burst` |
| Liquid Glass | `hex_weave` |
| Ferrofluid | `circuit_lattice` |
| Bio Organic | `void_blobs` |
| Fractured Memories | `memory_shards` |

Media fragments sample creator thumbnails when CORS allows (`crossOrigin=anonymous`).

## Integration surfaces

- **Experience preview Discover:** `Feed` → `VideoPlayer` `dripOrganic={presentation==='experience-v2'}`.
- **Experience preview Explore:** `DripExploreTile` organic when `visualVariant="artifact"`.
- **Classic `/feed` / `/explore`:** unchanged SVG path (`organic=false`).
- **Lab:** `/experience-preview/drip-lab` — six live families + staging For You tiles + SVG baseline.
- **Catalog doc:** `/drip-gallery` links to lab.

## Performance controls

- `useDripAnimationGate` — IntersectionObserver + `visibilitychange` + GPU slot lease.
- `getDripRenderCapabilities()` — tier `svg` | `canvas` | `canvas-hq`, max DPR cap.
- Animate only visible, slotted tiles; static paint when offscreen or budget full.

## Verification

```bash
node --test backend/tests/drip-organic-scene-stability.test.js
node --test backend/tests/drip-descriptor-stability.test.js
npm run build
npm run staging:drip:performance   # API latency snapshot
```

**Physical device FPS:** requires operator pass on hardware; lab shows live fps overlay per tile (emulation ≠ device).

**Hosted capture (2026-12-20):** Playwright `mobile-hosted` + `desktop-hosted` — `docs/screenshots/drip-organic/drip-lab-mobile-hosted.png`, `discover-organic-mobile-hosted.png`. API For You median **691ms** (`docs/staging-performance/drip-performance-2026-12-20.json`). Lab fps overlay from **browser emulation** only; not a substitute for iPhone Safari / Android Chrome hardware profiling.

## Review URLs (staging)

- https://cyberdope-staging.vercel.app/experience-preview/drip-lab
- https://cyberdope-staging.vercel.app/experience-preview/discover
- https://cyberdope-staging.vercel.app/experience-preview/explore
- https://cyberdope-staging.vercel.app/drip-gallery

## Hours (this session)

| Block | Hours |
|-------|------:|
| Architecture + organic scene derivation | 1.5 |
| Canvas renderer + GPU/visibility gates | 2.5 |
| Gallery + preview integration | 1.5 |
| Tests + docs + staging deploy | 1.0 |
| **Session total** | **~6.5** |

**Remaining (estimate):** WebGL glass/mercury pass on device matrix 4–6h; Playwright FPS harness on real devices 2–3h; polish transitions 2–4h.