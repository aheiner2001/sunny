# Sunny Fleet In-Repo Wiki (`docs/wiki/`)

> **For AI Assistants (ChatGPT, Codex, Copilot, Claude, Cursor) & Maintainers:**
> Always start here before editing code. Read [`AGENTS.md`](../../AGENTS.md) and the specific page below matching the area you are modifying.

---

## Navigation Map

| If you are working on... | Read this first | Key source files |
| :--- | :--- | :--- |
| **Overall structure & routes** | [`architecture-overview.md`](architecture-overview.md) | `src/app/`, `src/components/`, `src/context/AuthContext.tsx` |
| **Colors, layout, cards, CSS, UI changes** | [`ui-design-rules.md`](ui-design-rules.md) | `src/app/globals.css`, `src/components/DashboardGrid.tsx`, `src/lib/dashboardGridLayout.ts` |
| **Database, inspections, timesheets, mileage** | [`data-and-timesheets.md`](data-and-timesheets.md) | `src/lib/db.ts`, `src/lib/timesheets/`, `src/lib/maintenanceRules.ts` |
| **Vercel, GitHub Pages, AWS Lambda, Firebase Auth** | [`cloud-and-deployments.md`](cloud-and-deployments.md) | `courses/itm300/aws-lambda/index.mjs`, `.github/workflows/`, `src/lib/firebase.ts` |
| **Manager onboarding & safe AI editing** | [`../../HANDOFF.md`](../../HANDOFF.md) | Safe workflow, copy-paste AI prompts, service ownership |

---

## Mandatory Verification Commands

Before committing or opening a PR:
1. `npm run check` — runs `tsc --noEmit`, `next lint`, and `vitest run`
2. `NEXT_PUBLIC_BASE_PATH=/sunny npm run build && EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs` (and `""` for Vercel) — verifies `/` and `/sunny` routing & assets
3. `node --check courses/itm300/aws-lambda/index.mjs` — if Lambda code was touched

## Wiki Sync Rule

Whenever a PR changes architecture, data schemas, deployment rules, or UI tokens, update the matching `docs/wiki/*.md` page in the same PR so future AI edits stay consistent.
