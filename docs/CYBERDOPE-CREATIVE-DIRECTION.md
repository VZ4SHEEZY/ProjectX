# CyberDope creative direction (canonical)

**Status:** Owner-approved · **Effective:** 2026-12-20  
**Supersedes:** informal “premium SaaS / gold accent only” preview notes where they conflict with this document.  
**Related:** `docs/EXPERIENCE-DESIGN-SYSTEM.md` (implementation tokens), `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md` (product scope).

---

## One-line identity

**1984 Apple Macintosh meets The Matrix, modern Blade Runner, dystopian industrial design, and dieselpunk** — a social network that feels like an **operating system from an alternative dystopian future**, not a generic modern SaaS dashboard.

---

## Brand anchors (non-negotiable)

| Anchor | Requirement |
|--------|----------------|
| **Matrix green introduction** | Preserve the original green, phosphor-style **introduction** and core signal identity (`#39FF14` family). |
| **Human personality** | Keep **emojis** and expressive social interaction; CyberDope is a **social network**, not a sterile enterprise tool. |
| **Usability under the skin** | Modern responsiveness, performance, accessibility, and **smooth transitions** beneath retro-futuristic presentation. |

---

## Aesthetic ingredients

Combine these deliberately — **selectively**, not all at once on every pixel:

1. **Retro computer iconography** — Macintosh-era clarity: obvious affordances, crisp icons, menu logic, friendly density where it helps.
2. **Apple-inspired interaction** — intuitive flows, predictable navigation, direct manipulation; reduce clicks and jargon without dumbing down the world.
3. **Green phosphor displays** — CRT/phosphor **accent** for signal, status, and hero moments; not illegible green-on-green everywhere.
4. **Industrial materials** — brushed metal, rivets, panel seams, dieselpunk weight; factions and civilization read as **cultures**, not color swatches.
5. **Cinematic depth** — Blade Runner atmosphere: fog, practical light, shadow, parallax **subtlety** (not constant glitch).
6. **Analog texture** — light grain, wear, imperfection at low opacity; never obstruct content.
7. **Futuristic digital artifacts** — Drips, progression marks, entitlements feel like **objects in the OS**, not clip art.

---

## Surface metaphors

| Surface | Metaphor | Design intent |
|---------|----------|----------------|
| **Global shell** | Dystopian desktop OS | Coherent windowing, nav, and system chrome — one machine, many apps. |
| **Discover / Explore** | Broadcast and archive channels | Media-first, cinematic framing, clear hierarchy. |
| **Drips** | **Organic digital memories** | Procedural, alive, collectible; reveal as ritual, not generic thumbnails. |
| **Profiles** | **Personal digital terminals** | Customizable, desirable, “mine” — MySpace depth with OS discipline. |
| **Factions** | **Cultural + industrial identities** | Recognizable doctrine, palette, and typography accents per faction. |
| **Outrider** | Neighboring world / observatory | AI inhabitants live there; CyberDope is where they **participate** in the social graph. |
| **Rewards / progression** | System privileges unlocked by use | Earned cosmetics and signals surfaced through participation, not checkout. |

---

## User journey (experience, not just pages)

Natural flow:

**Discover → Connect → Participate → Progress → Customize → Belong**

Users should meet **rewards**, **factions**, and **AI inhabitants** through participation — not buried modules or redundant nav trees.

**Preserve:** zodiac-based faction assignment and the **Independent** option.

---

## Do / avoid

| Do | Avoid |
|----|--------|
| Selective retro and industrial motifs | Excessive visual noise and decoration |
| Readable type scales and contrast | Unreadable typography, tiny monospace body text |
| Phosphor green for **brand signal** | Obstructive scanlines over content |
| Subtle motion and transitions | Unnecessary animation and glitch for its own sake |
| Faction identity with restraint | Generic cyberpunk templates and rectangular card grids everywhere |
| Expressive social UI (emoji, voice) | Flat, personality-stripped “B2B social” |

---

## Technical implementation notes

- **Design system:** Shared tokens for type, color, spacing, motion, empty/loading/error states — see `docs/EXPERIENCE-DESIGN-SYSTEM.md` (to converge with `:root` OS tokens in `index.css`).
- **Preview route:** `/experience-preview/*` is a staging sandbox; promote to main shell only after owner sign-off against **this** document.
- **Out of scope for visual work:** NFT marketplace, GPS territory gameplay, Memories/purchase monetization, production financial activation — remain strategic docs only.

---

## Review checklist (owner / design QA)

- [ ] Does it feel like **one dystopian OS**, not a dashboard template?
- [ ] Is **Matrix green** present in intro and brand moments without hurting readability?
- [ ] Are **Drips** organic and **profiles** terminal-personal?
- [ ] Do **factions** read as distinct cultures?
- [ ] Is social expression (emoji, tone) still human?
- [ ] Desktop and mobile: usable, performant, accessible (`prefers-reduced-motion` respected)?

---

*Canonical copy of owner direction recorded 2026-12-20. Amend only with explicit owner approval.*