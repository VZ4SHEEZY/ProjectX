# CyberDope experience design system (v2 preview)

**Canonical creative direction:** `docs/CYBERDOPE-CREATIVE-DIRECTION.md` (owner-approved).  
**Scope:** `styles/experience-v2.css` and routes under `/experience-preview/*` until promoted platform-wide.

## Direction summary (implementation)

**1984 Mac × Matrix × Blade Runner × industrial dieselpunk** — dystopian **OS**, not SaaS. Preserve **green phosphor / `#39FF14`** brand introduction; Macintosh-clear affordances; cinematic depth; selective analog texture; human social expression (emoji). Preview tokens below will be **retuned** to phosphor green + industrial accents per canonical doc (gold accent in early preview is not final brand).

| Principle | Do | Avoid |
|-----------|-----|-------|
| Identity | OS chrome + readable body type; phosphor green signal; faction industrial accents | Generic dashboard, unreadable mono body |
| Layout | Terminal/profile metaphors, cinematic media frames | Cluttered panels, endless bordered cards |
| Motion | Smooth, purposeful; `prefers-reduced-motion` | Obstructive scanlines, decorative glitch |
| Factions | Cultural + industrial identity per faction | Flat recolor only |
| Drips | Organic digital memories (procedural canvas) | Generic geometric thumbnails |
| Profiles | Personal digital terminals (collectible customization) | Anonymous grid templates |

## Tokens (preview)

Defined on `.experience-v2`: `--xp-bg-deep`, `--xp-accent`, `--xp-signal`, `--xp-font-display`, `--xp-font-body`, `--xp-radius-lg`, `--xp-shadow-deep`.

## Journey navigation

**Discover → Connect → Participate → Progress → Customize → Belong**

Preview nav uses plain language: Discover, Explore, You; Factions and Outrider link to classic routes until those surfaces are reskinned.

## Components

- `ExperienceShell` — header, journey hint, desktop nav, mobile bar
- `ExperiencePreviewHub` — owner review index
- Embedded legacy `Feed` / `ExplorePage` inside `.xp-embed` with scoped overrides

## Accessibility

- Focus states inherit from buttons/links (add visible rings in next pass)
- Reduced motion disables transforms
- Semantic landmarks: `header`, `main`, `nav`

## Promotion criteria

Owner approves preview screenshots → merge shell into `App.tsx` header → replace `:root` dystopian OS tokens incrementally.