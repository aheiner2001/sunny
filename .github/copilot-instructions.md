# AI Assistant Instructions for Sunny Fleet

> **Authoritative Guide:** Read [`AGENTS.md`](../AGENTS.md) and [`docs/wiki/INDEX.md`](../docs/wiki/INDEX.md) before making any changes.

## Project Overview

Sunny Fleet is a mobile-first fleet accountability dashboard built with Next.js 14 App Router (`output: 'export'`), React 18, TypeScript, Tailwind CSS, Lucide icons, Cloud Firestore, and an AWS Lambda reporting backend (`courses/itm300/aws-lambda/index.mjs`).

The project deploys to both **Vercel** (root `/`) and **GitHub Pages** (`NEXT_PUBLIC_BASE_PATH=/sunny`).

## Build, Test, and Lint

Use npm and the checked-in `package-lock.json`:

```bash
npm install
npm run dev                          # http://localhost:3000
npm run check                        # TypeScript + ESLint + Vitest suite
npm test                             # Vitest suite (vitest run)
npm run build                        # Static production export (out/)
NEXT_PUBLIC_BASE_PATH=/sunny npm run build && EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs
```

## Required Reading by Task

- **Architecture & Routes:** [`docs/wiki/architecture-overview.md`](../docs/wiki/architecture-overview.md)
- **Styling, Colors & Dashboard Cards:** [`docs/wiki/ui-design-rules.md`](../docs/wiki/ui-design-rules.md)
- **Firestore, Timesheets, Training & Mileage:** [`docs/wiki/data-and-timesheets.md`](../docs/wiki/data-and-timesheets.md)
- **AWS Lambda, Firebase JWT Auth & Hosting:** [`docs/wiki/cloud-and-deployments.md`](../docs/wiki/cloud-and-deployments.md)
- **Owner Handoff & Safe Branch Workflow:** [`HANDOFF.md`](../HANDOFF.md)

## Non-Negotiable Rules

- Never commit directly to `main`; create a branch and open a PR.
- Keep all data mutations inside `dbService` (`src/lib/db.ts`) and `timesheetStore` (`src/lib/timesheets/`), using `sanitizeForFirestore`.
- Use `withBasePath()` (`src/lib/basePath.ts`) for static asset paths and query parameters (`?id=...`) for dynamic routes (`/inspect`, `/vehicles/detail`).
- Follow [`docs/wiki/ui-design-rules.md`](../docs/wiki/ui-design-rules.md): use curated dashboard color swatches (`DASHBOARD_CARD_COLORS`) and restrained contrast—never unconstrained raw color pickers or heavy card shadows.
- Preserve stateless Firebase ID token verification (`authorizeManagerHttpRequest`) on HTTP Lambda routes.
- Update `docs/wiki/*.md` in the same PR when architecture, UI tokens, or data contracts change.
