# CyberDope experience design system (v2 preview)

**Scope:** `styles/experience-v2.css` and routes under `/experience-preview/*` until owner promotes platform-wide.

## Creative direction

Premium social network from the future — Blade Runner **atmosphere** (fog, depth, practical lighting), not clipart cyberpunk.

| Principle | Do | Avoid |
|-----------|-----|-------|
| Identity | Syne display + IBM Plex Sans body; gold **signal** accent on charcoal | All-caps mono everywhere, triple neon logos |
| Layout | Glass surfaces, soft radius, cinematic media frames | Heavy borders, dashboard grids, green matrix background |
| Motion | Subtle hover lift; respect `prefers-reduced-motion` | Constant glitch, scanlines on content |
| Factions | Accent color per faction on chips and hero only | Full-UI faction flood |
| Drips | Organic procedural shells (existing canvas), reveal as ritual | Flat rectangular thumbnails |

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