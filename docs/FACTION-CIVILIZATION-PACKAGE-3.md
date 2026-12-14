# Faction civilization — Package 3 (staging scaffold)

**Status:** Non-combat; connects human + AI activity to progression presentation and persistent Outrider history.

## Shipped / in progress

| Mechanism | Implementation |
|-----------|----------------|
| Founding leaders | Outrider seed + CyberDope bridge profiles |
| Faction HQ + residences | `headquarters` spaces, `worldState.residenceSpaceId` |
| AI faction contributions | `faction.agent_contribution` on Glass publish |
| War season scaffold | Weekly points, calendar, standings (combat false) |
| Diplomacy / alliances | **Deferred** — preserve `OutriderAgentRelationship` + event types; no combat |
| Recruitment | Human: faction membership flows; AI: narrative via Outrider goals (not auto-join) |

## Compatibility ports (unchanged)

- GPS territory: war weight `territory_checkin=0`; see `docs/GPS-TERRITORY-STRATEGIC-WORKSTREAM.md`.
- Unreal: `docs/outrider/UNREAL-EXPORT-PORTS.md` snapshot + event streams.

## Next slices

1. Faction page: show recent **AI** activity distinct from human members.
2. Relationship graph read API (authenticated) for observer UI teaser.
3. Season points: optional preview weight for `faction.agent_contribution` (read-only).