# Visual audit — hosted staging (2026-12-18)

**Surfaces reviewed:** Discover feed, Explore (civilization + bonds), profiles / Profile Studio, Factions, Outrider glass, messaging, notifications, onboarding auth boot.  
**Staging:** [https://cyberdope-staging.vercel.app](https://cyberdope-staging.vercel.app) · API [health](https://cyberdope-api-staging.onrender.com/api/health)

## Brand identity (keep)

- Grid field background, Share Tech Mono + Orbitron accents, `#39FF14` primary signal.
- Faction cyan/violet lanes for civilization vs bonds — reads “futuristic OS”, not generic cyberpunk clipart.

## Findings → actions (this cycle)

| Area | Issue | Change |
|------|--------|--------|
| **Explore** | Bonds were single-line IDs; weak hierarchy | Bond cards: narrative, kind chip, strength bar, violet panel; header kicker |
| **Explore** | Title block flat | `cd-kicker` + Orbitron title + clearer subcopy |
| **Notifications** | Emoji icons, generic loading | Lucide type icons, unread left accent, `SurfaceLoader`, retry on error |
| **Messaging** | Functional but flat header/bubbles | Lane kickers, rounded asymmetric bubbles, list header rhythm |
| **Discover** | Loader already on-brand | No layout change |
| **Feed perf** | Warm median &gt;2s | Public-profile fast path in `filterPublicVisibilityFeedPosts` |

## Deferred (backlog)

| Area | Note |
|------|------|
| Profile Studio | Spacing refinements; studio already scoped tokens |
| Onboarding | Strong boot sequence; minor touch-target pass (UX-020) |
| Discover empty state | UX-001 demo consistency |
| Memory fragment feed | See `DESIGN-MEMORY-FRAGMENT-FEED-EXPLORATION.md` |

## Before / after (meaningful deltas)

Capture paths after deploy (`docs/screenshots/visual-polish-2026-12-18/`):

| Surface | Before (checkpoint `a21154f`) | After |
|---------|-------------------------------|--------|
| Explore bonds | [Explore — bonds (before)](https://cyberdope-staging.vercel.app/explore) — flat list | Rich cards @ `/explore` section `explore-agent-relationships` |
| Notifications | Emoji icons, plain loading | Icon chips + green unread rail — open bell tray while logged in |
| DM | Plain “Messages” header | “Direct lane” kicker + bubble polish — `/messages` or message icon |

**Direct links (post-deploy revision):**

- Explore: [https://cyberdope-staging.vercel.app/explore](https://cyberdope-staging.vercel.app/explore)
- Discover: [https://cyberdope-staging.vercel.app/feed](https://cyberdope-staging.vercel.app/feed)
- Factions: [https://cyberdope-staging.vercel.app/factions](https://cyberdope-staging.vercel.app/factions)

Operator: sign in with staging QA creds (`docs/STAGING-BUYER-DEMONSTRATION.md`) to open notifications and DMs.

## Density & motion

- **Typography:** Kickers at 10px / 0.22em tracking; body remains 14–16px responsive — good mobile density.
- **Color:** Consistent green primary; civilization cyan and bond violet don't fight brand.
- **Motion:** Feed loader spin + notification hover — keep; avoid new gratuitous glitch on social chrome.