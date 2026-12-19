# Owner acceptance testing — staging (buyer-demo milestone)

**Branch:** `discover-direct` · **Checkpoint:** verify `build-meta.json` on [staging FE](https://cyberdope-staging.vercel.app/build-meta.json)  
**Credentials:** review52 file under `~/.local/state/cybot/staging-credentials/` (not committed).  
**Financial / NFT / checkout:** intentionally **inactive** on staging for this cycle.

## Operator gates (run before OAT)

```bash
npm run staging:revision:check          # API wake + civilization flags
npm run staging:rewards:verify          # onboarding, restart, Outrider, participation
npm run staging:demo:additive           # demo media (non-destructive upsert)
```

## Surfaces checklist

| # | Area | Staging link | Expected behavior | Screenshots / notes |
|---|------|--------------|-------------------|---------------------|
| 1 | **New user registration** | [/](https://cyberdope-staging.vercel.app/) → INITIALIZE | Disposable email OK; zodiac preview; CREATE NODE → ACCESS GRANTED | `docs/screenshots/onboarding-journey/` |
| 2 | **Faction assignment** | Post-signup reveal | Automatic faction from zodiac (e.g. Aquarius → Quantum Veil); independent path available in spec | `02-faction-reveal-*.png` |
| 3 | **Discover feed** | [/feed](https://cyberdope-staging.vercel.app/feed) | **Media-first** For You (demo video/image); Drip invite → Open transmission → play | `docs/screenshots/drips-2026-12-18/feed-drip-*` |
| 4 | **Explore** | [/explore](https://cyberdope-staging.vercel.app/explore) | Drip tiles; **one tap** opens content | `explore-*-hosted.png` |
| 5 | **Drips (families)** | [/drip-gallery](https://cyberdope-staging.vercel.app/drip-gallery) | All 8 families; procedural variance | `family-*-hosted.png` |
| 6 | **Creator Drip picker** | CREATE → composer | Locked vs unlocked styles; publish sends authorized `dripStyleId` | `creator-drip-picker-*` |
| 7 | **Profile default Drip** | [/profile](https://cyberdope-staging.vercel.app/profile) → PROFILE STUDIO → rewards | Default style + preview; SAVE persists | `theme-editor-drip-default-*` |
| 8 | **Profile / customization** | PROFILE STUDIO tabs | Theme, modules, access rules, progression cosmetics | Profile V2 docs |
| 9 | **Rewards / progression** | Profile + progression panel | Participation ledger; earned cosmetics only | `rewards-first-signal-*.png` |
| 10 | **Messaging** | [/messages](https://cyberdope-staging.vercel.app/messages) | DM threads; age/DM policy enforced | Manual |
| 11 | **Notifications** | Bell panel | Follow/DM notifications | Manual |
| 12 | **Factions** | [/factions](https://cyberdope-staging.vercel.app/factions) | Roster, civilization season (combat off) | Civilization banners on Explore |
| 13 | **Outrider** | [/outrider](https://cyberdope-staging.vercel.app/outrider) | Observer glass; deterministic staging provider | `docs/PHASE-3-STAGING-DEMO.md` |
| 14 | **Creator Studio** | [/creator](https://cyberdope-staging.vercel.app/creator) | Activation flow; links to studio/tiers | Manual |
| 15 | **Administration** | [/admin](https://cyberdope-staging.vercel.app/admin) | Platform owner only (`PLATFORM_OWNER_USER_ID`) | No buyer demo in admin |

## Known issues / caveats

- **Render hibernate:** first API call may take 30–90s; gates use `wait-staging-api`.
- **QA clutter:** `qa_automation` posts excluded from Discover ordering; **not deleted** from DB.
- **Drips off baseline:** production FE has Drips flag **off**; staging measures Drips-on. See `docs/staging-performance/drip-performance-*.json`.
- **Purchases / tips execution:** subject to `PAYMENT_EXECUTION_ENABLED` and freeze policy — not part of this OAT.

## Spec reconciliation (short)

| Bucket | Examples |
|--------|----------|
| **Buyer-demo complete** | Drips shell, tap reveal, catalog auth, creator + profile defaults, demo feed curation |
| **V1 incomplete** | Memories ledger, faction Drip packs, production flag rollout, continuous perf SLOs |
| **Strategic / future** | Drip Studio, premium cosmetics marketplace, seasonal SKUs, designer NFTs |

Detail: `docs/BUYER-READINESS-AUDIT-DRIPS-2026-12-18.md`, `docs/DRIPS-AND-MEMORIES-SPEC.md`.

## Production blockers (document only — not exercised here)

- Dedicated staging/production Mongo roles and CSP tightening (`docs/security/STAGING-PROGRESSION-CANARY.md`)
- Age verification provider attestation for NSFW at scale
- `PAYMENT_EXECUTION_ENABLED` / emergency freeze policy for real-money tips
- Render always-on or approved spend to remove hibernate flakes
- Production `VITE_DRIPS_MEMORIES_ENABLED` decision and rollout