# GPS / geographic territory — strategic workstream (permanent)

**Status:** Architecture preserved; **full gameplay deferred** until core civilization loop is functional on staging.

## Blueprint source

- `docs/CYBERDOPE_BLUEPRINT_SUMMARY.md` Tier 6 — GPS check-ins, district overlords, territory points
- `docs/release-3a/ARCHITECTURE.md` — extension ports for privacy-preserving location evidence, territory, battles (not implemented)

## Preserved foundations (do not delete)

- War season weights include `territory_checkin` with weight **0** until live (`docs/PHASE-5B-WAR-SEASON-RULES.md`)
- Progression architecture reserves location evidence ports without production location DB
- Privacy: no production GPS DB; future check-ins require explicit mobile permission UX and retention policy

## Active engineering (pre-gameplay)

- Document data models and threat model before map UI
- Honest “not live” gates on any map teaser
- No Google Places / paid location API spend without operator authorization

## NFT

NFT / Thirdweb collectibles removed from **active** roadmap; existing wallet/tip code and blueprint references remain historical only.