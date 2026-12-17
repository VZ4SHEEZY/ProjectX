# Staging onboarding review

**Staging only.** Production is unchanged. No backfill of existing users' faction assignments.

## URLs

| Step | URL |
|------|-----|
| Start (sign up) | https://cyberdope-staging.vercel.app/ |
| After login — feed + welcome | https://cyberdope-staging.vercel.app/feed |
| Profile + progression | https://cyberdope-staging.vercel.app/profile |
| Factions directory | https://cyberdope-staging.vercel.app/factions |
| Example zodiac faction (Aquarius → Quantum Veil) | https://cyberdope-staging.vercel.app/factions/quantum_veil |
| Explore | https://cyberdope-staging.vercel.app/explore |
| Outrider observer | https://cyberdope-staging.vercel.app/outrider |

## Manual walkthrough (new account)

1. Open the home URL → **INITIALIZE**.
2. Enter username, email, password.
3. Either check **Independent (Unaffiliated)** or enter **birth date** and confirm the zodiac → faction preview (e.g. `2000-01-25` → Aquarius → Quantum Veil).
4. **CREATE NODE** → cinematic **Faction Assigned** reveal → **ENTER THE NETWORK**.
5. Complete **Profile setup** → **SAVE & DISCOVER**.
6. On feed, read the civilization welcome banner; open **FACTIONS** → your faction → founding leader and locked membership copy for zodiac users.
7. Log out (header) and **LINK_IN** again; faction and profile should persist.

## Regression gates

- **CI (isolated):** `e2e/onboarding-zodiac-assignment.spec.ts` (desktop + mobile) on every push.
- **Backend:** `backend/tests/zodiac-faction-assignment.test.js` (12-sign mapping).
- **Hosted staging:** `npm run staging:onboarding:verify` → `e2e/hosted-staging-onboarding-complete-journey.spec.ts`.
- **Autonomous gate:** `node scripts/cybot/autonomous-dev-gate.mjs run staging_onboarding`.

## Screenshots (automation)

Hosted E2E writes step captures under `docs/screenshots/onboarding-journey/` when the gate runs locally or on the agent host.