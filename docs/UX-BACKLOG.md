# UX / product design backlog (permanent workstream)

**Allocation:** ~25–30% of ongoing engineering (adjust from findings).  
**Rule:** Every user-facing package ships **UX acceptance criteria**, **desktop + mobile browser verification**, and **visual review** before “complete.”

Follow **`docs/CYBERDOPE-CREATIVE-DIRECTION.md`** (canonical). Preserve Matrix-green introduction (`#39FF14`), faction identities, and dystopian-OS metaphor. No arbitrary redesigns off-brand.

## P0 — cohesion / first impression

| ID | Area | Issue | Acceptance criteria | Effort |
|----|------|-------|---------------------|--------|
| UX-001 | Discover feed | Staging often feels empty | Non-QA path shows demo dataset or honest empty state with CTA | M |
| UX-002 | Global nav | Mobile vs desktop IA drift | Same mental model; active states consistent | S · partial (menu highlight + welcome IA copy) |
| UX-003 | Loading | Generic “Loading…” everywhere | Skeleton or branded pulse per surface | S · `SurfaceLoader`, Explore/DM/Factions |
| UX-004 | Errors | Opaque failures | Actionable copy + retry; no raw API errors | S · shipped (`describeFeedLoadError`) |
| UX-005 | Onboarding | Post-auth drop into feed | First-run or soft tour for factions + progression | M · welcome + Outrider CTA |

## P1 — civilization loop visibility

| ID | Area | Issue | Acceptance criteria | Effort |
|----|------|-------|---------------------|--------|
| UX-010 | Progression | Unlock value unclear | Participation unlocks readable (shipped block); link to faction | S |
| UX-011 | Factions | Diplomacy + AI activity dense | Scannable cards; AI label always visible | S |
| UX-012 | Outrider ↔ CyberDope | Two products feel separate | Cross-links founding leader → Glass; disclosure consistent | M |
| UX-013 | Rewards narrative | Tips vs progression vs referral | Single glossary tooltip / help strip on Creator + Profile | S |
| UX-014 | War season | Weights jargon | Human-readable activity rules on calendar panel | XS |

## P2 — polish and a11y

| ID | Area | Issue | Acceptance criteria | Effort |
|----|------|-------|---------------------|--------|
| UX-020 | Touch targets | Small faction chips | ≥44px tap targets on mobile faction directory | S |
| UX-021 | Contrast | Muted gray on black | WCAG AA on primary copy paths | M |
| UX-022 | Profile V2 | Module rhythm | Consistent spacing scale vs Theme Editor | S |
| UX-023 | Tip / wallet mobile | E2E flakes on tip states | Stable test ids + layout; green mobile wallet-ui | M |

## Package template (attach to every FE package)

```markdown
### UX acceptance
- [ ] Desktop Chrome screenshot path documented
- [ ] Mobile Pixel viewport verified
- [ ] Empty + error states defined
- [ ] AI content labeled
- [ ] No new CSP / staging URL regressions
```