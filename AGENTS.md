# CyberDope agent instructions

Repository: `/home/cybot/cyberdope-direct` (canonical local workspace).

## Development workflow

Follow [docs/DEVELOPMENT-WORKFLOW.md](docs/DEVELOPMENT-WORKFLOW.md) for environments, verification, login, tests, preview, and staging promotion.

Hard constraints (unless the user explicitly authorizes otherwise):

- Do **not** deploy to production.
- Do **not** reset passwords, overwrite databases, or modify hosted Render/Vercel/Atlas settings.
- Use existing infrastructure only (Vite, backend, Playwright, loopback preview service, documented staging hosts).
- Prefer Node **v24** for build/typecheck/e2e parity.

## Standard verification (before reporting completion)

1. `./node_modules/.bin/tsc --noEmit`
2. `npm run build`
3. Relevant Playwright specs (at minimum discover smoke when touching feed UI)
4. Note hosted health only with read-only HTTP checks; do not wake or reconfigure services.

Review URLs (read-only checks):

| Environment | Frontend | API health |
|-------------|----------|------------|
| Production | https://project-x-sage-nine.vercel.app | https://cyberdope-api.onrender.com/api/health |
| Staging | https://cyberdope-staging.vercel.app | https://cyberdope-api-staging.onrender.com/api/health |
| Local validated preview | http://127.0.0.1:15173 | http://127.0.0.1:18081/api/health |

Local `npm run dev` requires `backend/.env` with the same `MONGODB_URI` (and compatible `JWT_SECRET`) as the environment where the account lives, or a `.env` that points `VITE_API_URL` at a reachable hosted API.

## End-of-task report (required)

After **every** development task, include all of the following sections in the final message:

1. **Work completed** — what was done in plain language.
2. **Features added or improved** — user-visible or architectural; say “none” if not applicable.
3. **Bugs fixed** — root cause and fix; say “none” if not applicable.
4. **Files changed** — paths only (no secrets).
5. **Build and test results** — exact commands, exit codes, and pass/fail counts.
6. **Remaining issues** — blockers, flakes, or hosted drift.
7. **Deployment status** — what is **not** deployed; preview/staging/production notes.
8. **Review URL** — one clickable link where the user can review the work (loopback preview or hosted site as appropriate).
9. **Recommended next development task** — single concrete follow-up.

Bridge tasks may also wrap the summary with `CYBOT_RESULT_BEGIN` / `CYBOT_RESULT_END` when requested; still include the nine sections above inside that block.