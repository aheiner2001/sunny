# AGENTS.md — Sunny Fleet Environment Guide

Repository: `sunny` (Sunny Fleet Management System — BYU-Idaho CSE 499 Senior Project & Operations Platform).

---

## 📚 Authoritative In-Repo Wiki (`docs/wiki/`)

**Before planning or editing code, ALWAYS read [`docs/wiki/INDEX.md`](docs/wiki/INDEX.md) and the page matching your task:**
- **Overall Architecture & Routes:** [`docs/wiki/architecture-overview.md`](docs/wiki/architecture-overview.md)
- **UI Design Rules & Clean Dashboard Styling:** [`docs/wiki/ui-design-rules.md`](docs/wiki/ui-design-rules.md)
- **Data, Timesheets, Training & Maintenance Invariants:** [`docs/wiki/data-and-timesheets.md`](docs/wiki/data-and-timesheets.md)
- **Cloud, Auth, Vercel, GitHub Pages & AWS Lambda:** [`docs/wiki/cloud-and-deployments.md`](docs/wiki/cloud-and-deployments.md)
- **Manager Handoff & Safe AI Workflow:** [`HANDOFF.md`](HANDOFF.md)

---

## 🧭 Navigation Pointers

- **Senior Project Milestones & Progress**: Read [`courses/cse499/NOTES.md`](courses/cse499/NOTES.md), [`courses/cse499/ROADMAP.md`](courses/cse499/ROADMAP.md), and [`README.md`](README.md).
- **Backend AWS Lambda Source**: [`courses/itm300/aws-lambda/index.mjs`](courses/itm300/aws-lambda/index.mjs) (automated CI/CD deployment via [`.github/workflows/deploy-lambda.yml`](.github/workflows/deploy-lambda.yml)).
- **Domain & UI Surfaces**:
  - Dashboard & Customizable Grid: [`src/app/dashboard/page.tsx`](src/app/dashboard/page.tsx), [`src/components/DashboardGrid.tsx`](src/components/DashboardGrid.tsx), [`src/lib/dashboardGridLayout.ts`](src/lib/dashboardGridLayout.ts)
  - Vehicle Inspections: [`src/app/inspect/InspectClient.tsx`](src/app/inspect/InspectClient.tsx)
  - Timesheet & Shifts: [`src/app/timesheets/TimesheetsClient.tsx`](src/app/timesheets/TimesheetsClient.tsx)
  - Pending Findings: [`src/app/pending/page.tsx`](src/app/pending/page.tsx)
  - Reports & Lambda Preview: [`src/app/reports/page.tsx`](src/app/reports/page.tsx), [`src/lib/weeklyReportApi.ts`](src/lib/weeklyReportApi.ts)
  - Checklist & Theme Settings: [`src/app/settings/page.tsx`](src/app/settings/page.tsx)
  - Training Logic: [`src/lib/training/trainingDomain.ts`](src/lib/training/trainingDomain.ts)
- **Dual-Hosting Base Path Rules**:
  - **GitHub Pages**: uses `NEXT_PUBLIC_BASE_PATH=/sunny`
  - **Vercel**: uses root `/`
  - Always verify with `node scripts/check-hosting-build.mjs` when altering routes or public asset references.

---

## 🎨 UI & Code Invariants (Non-Negotiable)

1. **Clean UI Enforcement:** Follow [`docs/wiki/ui-design-rules.md`](docs/wiki/ui-design-rules.md). Never add raw unconstrained `<input type="color">` wheels, blinding neon colors, or heavy drop-shadow card nesting. Use curated tokens in `src/lib/dashboardGridLayout.ts` and `src/app/globals.css`.
2. **Data Boundary:** Always mutate fleet state through `dbService` (`src/lib/db.ts`) and `timesheetStore` (`src/lib/timesheets/timesheetStore.ts`), using `sanitizeForFirestore` before Firestore writes.
3. **API Security:** All HTTP routes in `courses/itm300/aws-lambda/index.mjs` must verify `Authorization: Bearer <Firebase_ID_Token>` via `authorizeManagerHttpRequest`. Never trust client-supplied `?role=manager` query params.

---

## 🛡️ Verification Guardrails

Always run the full suite before opening a PR or committing code:
- **Comprehensive check**: `npm run check` (runs TypeScript type-check, ESLint, and Vitest suite)
- **Unit & Integration Tests**: `npm test` (`vitest run`)
- **Hosting URL validation**: `NEXT_PUBLIC_BASE_PATH=/sunny npm run build && EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs` (and with `""` for Vercel root `/`)
- **Lambda syntax validation** *(when Lambda changes)*: `node --check courses/itm300/aws-lambda/index.mjs`

---

## 🔄 Wiki Synchronization Rules

1. **In-Repo Mini-Wiki (`docs/wiki/`):** Whenever a PR changes architecture, data rules, UI tokens, or deployment config, update the matching `docs/wiki/*.md` page in the same PR.
2. **Local Personal Wiki (`/Users/aaronheiner/wiki`, when present locally):** When working in Aaron's local environment, also sync `wiki/entities/sunny-fleet.md`, document reusable patterns under `wiki/concepts/`, append to `log.md`, and run `python3 scripts/lint.py` in `/Users/aaronheiner/wiki`.
