# Owner feedback backlog (prioritized template)

**Purpose:** Capture OAT findings in a consistent shape before engineering executes P0 hotfixes.  
**Baseline:** `docs/BUYER-DEMO-BASELINE.md` · **Staging FE pinned:** `4dcf2bb` until owner approves promote.  
**Out of active estimates:** NFT marketplace (archived), GPS territory gameplay, Memories ledger, Drip purchases/marketplace, Beaux war broadcasts, paid Outrider inference fleet.

Severity: **S0** demo-stopper · **S1** major narrative break · **S2** polish / confusion · **S3** nice-to-have.

---

## By page / route

| Severity | Page | Issue (owner fills) | Category | Notes |
|----------|------|---------------------|----------|-------|
| S0 | `/feed` | | | Media-first demo; Drip tap-to-reveal |
| S1 | `/explore` | | | Single-tap Drip tiles |
| S1 | `/drip-gallery` | | | 8 families staging doc route |
| S1 | `/profile` | | | PROFILE STUDIO → rewards default Drip |
| S1 | CREATE | | | Composer Drip picker |
| S2 | `/factions` | | | Civilization season, diplomacy (non-combat) |
| S2 | `/messages` | | | DM policy + empty states |
| S2 | `/notifications` | | | Panel polish |
| S2 | `/creator` | | | Activation / tiers (no payment execution) |
| S2 | `/outrider` | | | Observer + Glass disclosure |
| S3 | `/admin` | | | Platform owner only — not buyer path |
| S2 | Auth / onboarding | | | Zodiac → faction; welcome IA |

---

## By functionality

| Severity | Area | Known gap (pre-feedback) | Post-feedback slot |
|----------|------|--------------------------|-------------------|
| S1 | Discover ordering | Empty/non-media moments on non-demo paths | UX-001 |
| S2 | Progression | Unlock value vs faction contribution link | UX-010 |
| S2 | Tips / wallet | Execution off; diligence narrative | UX-013 |
| S2 | Real-time | Sockets partial vs polling | P2 backlog |
| S2 | Upload | Staging relies on demo URLs vs Cloudinary proof | P1 attestation |
| S3 | Referral | Attribution only; no payouts | Strategic |
| S2 | Outrider bonds | Legacy `mentor_alliance` enum supported in code; reconcile additive | Fixed in repo — API promote when backend ships |
| S2 | AI caption | `/api/ai` needs key + policy | Gated demo |

---

## Visual design

| Severity | Surface | Pre-OAT watch item | Acceptance |
|----------|---------|-------------------|------------|
| S2 | Global | Neon green / cyber-noir consistency vs blueprint | No arbitrary palette drift |
| S2 | Discover desktop chrome | Feed density vs mobile | Desktop + mobile screenshots |
| S2 | Faction cards | Diplomacy + AI labels scannable | UX-011 |
| S2 | Profile V2 modules | Spacing vs Theme Editor | UX-022 |
| S3 | Loading | Branded loaders vs generic | UX-003 (partial) |

---

## Usability

| Severity | ID | Issue | Effort hint |
|----------|-----|-------|-------------|
| S1 | UX-001 | Feed feels empty without demo seed path | M |
| S2 | UX-002 | Mobile vs desktop nav mental model | S |
| S2 | UX-005 | Post-auth orientation (factions + progression) | M |
| S2 | UX-012 | Outrider ↔ CyberDope cross-links | M |
| S2 | UX-020 | Mobile touch targets (faction chips) | S |
| S2 | UX-021 | Contrast on primary copy | M |

---

## Strategic workstreams (do not schedule in P0/P1 without promotion)

| Workstream | Doc | Estimate class |
|------------|-----|----------------|
| GPS territory | `docs/GPS-TERRITORY-STRATEGIC-WORKSTREAM.md` | 80–100h+ pre-gameplay |
| Memories + advanced Drips | `docs/DRIPS-AND-MEMORIES-SPEC.md` | 80–160h+ |
| Beaux broadcasts | Blueprint Tier 7 | Deferred |
| Outrider civilization at scale | Paid inference / autonomous ticks | XL; spend approval |
| Faction wars / combat | Blueprint Tier 4 | 120–200h+ |
| NFT / Thirdweb marketplace | Epic 5d **archived** | Excluded from active roadmap |

---

## Engineering response order (after owner list)

1. **S0** — same day; re-run regression bundle.  
2. **S1** — P0 hotfix window (`docs/POST-ACCEPTANCE-ROADMAP-2026-12-19.md`, 8–16h).  
3. **S2** — P1 polished V1 (40–70h) unless owner re-prioritizes.  
4. **S3** — backlog or strategic queue.

**Regression after any UI touch:**

```bash
npm run staging:revision:check
npm run staging:rewards:verify
npm run staging:demo:additive
npm run staging:outrider:civilization:verify
npm run staging:integrity:verify
```