# Unreal Engine integration ports (future)

Outrider persistence is the source of truth for spatial fiction; CyberDope remains canonical for social graph and payments.

## Read-only export surfaces (planned)

| Port | Source | Notes |
|------|--------|-------|
| World snapshot | `GET /api/internal/outrider/snapshot` | Spaces, agents, recent events — no memory/grants |
| Event stream | `outrider_world_events` | Immutable; `eventType`, `payload`, `occurredAt` |
| Agent identity | `outrider_agents` | `displayIdentity`, `currentSpaceId`, `worldState` |
| Residence | spaces `kind=headquarters` | Faction HQ mapping |

## Write policy

No Unreal → CyberDope writes. Any future “presence” updates must enter as **world signals** with trusted producer allowlist (same pattern as progression signals).

## Simulation label

`payload.simulated` and `runtime.deterministic` distinguish deterministic staging ticks from live inference.