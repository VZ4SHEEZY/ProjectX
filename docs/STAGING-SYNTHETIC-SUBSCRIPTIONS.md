# Staging synthetic subscriptions

Server-authoritative patron entitlements for Creator Economy integration **without** real-money checkout.

## Gates

| Variable | Purpose |
|----------|---------|
| `SYNTHETIC_SUBSCRIPTIONS_ENABLED=true` | Enables `CreatorSubscription` lookups, module/post gates, `/api/subscriptions/*` |
| `PAYMENT_EXECUTION_ENABLED` | Remains `false` for subscriptions — synthetic routes reject `paymentMethod` when execution is on |

Production (`NODE_ENV=production`) returns **404** for all `/api/subscriptions/*` routes and never honors synthetic authority.

Mutations on `POST /api/subscriptions/synthetic` are audit-logged (`synthetic_subscription_mutation`). **`revoke`** is platform-admin only; subscribers may **`cancel`** their own enroll.

## API

- `GET /api/subscriptions/status/:creatorId` — tiers + viewer entitlement
- `GET /api/subscriptions/me` — subscriber’s rows (authenticated)
- `POST /api/subscriptions/synthetic` — `{ action: subscribe\|cancel\|revoke, creatorId, tierId? }`

## Seeds

`POST /api/qa/personal-worlds` (or `npm run staging:personal-worlds:seed`) upserts:

- `pw_gold_archive` — patron tiers + subscriber-only synthetic post/module
- `pw_patron_alec` — **active** patron (unlocks gold archive)
- `pw_patron_expired`, `pw_patron_cancelled`, `pw_patron_revoked` — negative matrix personas

Password: `pw-seed-personal_worlds_showcase` (demo emails `@demo.cyberdope.staging`).

`POST /api/qa/synthetic-subscriptions` re-runs only the subscription matrix.

## Render

`npm run staging:product:env` sets `SYNTHETIC_SUBSCRIPTIONS_ENABLED=true` on staging API (`srv-dahgb0vqj5pc73ajc9sg`).

## Security

- Restricted media URLs (`synthetic.cyberdope.test`) stay out of unauthorized feeds.
- Age verification remains independent (`hasVerifiedAge` fail-closed).
- No duplicate payment ledger — synthetic `source: synthetic` only.