# Phase 5b — War season rules (non-combat)

**Season:** `civilization-preview-v1`  
**Combat:** `combatEnabled: false` (buyer-demo / staging observation)  
**Authority:** Blueprint Tier 4 (`docs/CYBERDOPE_BLUEPRINT_SUMMARY.md`); full PvP, takeovers, and territory remain V2.

## Purpose

Expose honest **weekly season structure** and **eligible activity categories** before battles go live. Season points in this phase are **demonstration and projection-aligned**, not a second progression engine and not a financial ledger.

## Weekly calendar

| Week | Label | Status (preview) |
|------|--------|------------------|
| 1 | Calibration | **closed** — baseline faction checkpoints recorded |
| 2 | Observation | **active** (demo default) — season points from eligible activity |
| 3 | Observation | scheduled |
| 4 | Reckoning | scheduled — hall-of-fame snapshot (read-only); no takeovers |

- **Week length:** 7 days UTC.  
- **Season bounds:** Set on the persisted `FactionWarSeason` document (`startsAt` / `endsAt`).  
- **Current week:** Derived from server UTC and season bounds; never inferred from client clocks.

## Scoring source (preview)

`scoringSource: progression_projection`

Faction **season points** for the active observation week use **canonical faction progression checkpoint totals** (same source as civilization standings). No admin engagement stats, no synthetic feed metrics, no duplicate XP math.

When live war scoring ships (post-demo), additional **activity point** channels below may add **bounded** weekly credit through the progression outbox only — still not a parallel ledger.

## Eligible activity categories (non-combat weights)

These weights apply when point capture is enabled for a week. In preview, only the **progression checkpoint** channel is active.

| Category | Key | Weight (preview) | Notes |
|----------|-----|------------------|--------|
| Faction progression checkpoint | `progression_checkpoint` | 1.0 | Canonical `ProgressionProjection` scope `faction` |
| Member post (faction-tagged) | `faction_post` | 0 | Disabled until moderation + policy sign-off |
| Verified tip (creator in faction) | `economy_support_final` | 0 | Enqueues progression only; war weight off in preview |
| Cross-faction viral credit | `cross_faction_viral` | 0 | Release 3A policy — not war input in preview |
| GPS / territory | `territory_checkin` | 0 | Tier 6 — not started |
| AI / Outrider agent action | `outrider_signal` | 0 | Observer only; no war write path |
| Referral / affiliate | `referral_commission` | 0 | **Never** war points; separate economy (Tier 3) |

## Future combat gates (documented, not active)

| Mechanic | Blueprint rule | Gate |
|----------|----------------|------|
| Weekly battle | Head-to-head faction matchups | `combatEnabled: true` + signed season policy |
| Takeover | ~3× weekly point lead | Combat + member minimums |
| Fracture | 10K+ members split | Separate epic |
| Hall of Fame | Persist week winners | Enabled week 4 reckoning (read-only in preview) |

## Staging

- Seed: `POST /api/qa/war-season-demo` (included in `npm run staging:phase3:seed`).  
- Weekly rows: `FactionWarWeekStanding` with `dataSource: staging_demonstration`.  
- API: `GET /api/factions/civilization/season`.

## Buyer-demo vs public V1

| Milestone | 5b deliverable |
|-----------|----------------|
| **Buyer-demo** | Rules doc, calendar UI, weekly leaderboard from projection-aligned points, combat off |
| **Public V1** | Signed policy, live activity capture via progression worker, optional combat season |