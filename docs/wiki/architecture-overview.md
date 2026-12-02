# Architecture Overview

Sunny Fleet is a mobile-first operations and accountability web application built for mobile vehicle detailing teams.

---

## Technology Stack

- **Frontend:** Next.js 14 App Router (`output: 'export'` static site), React 18, TypeScript, Tailwind CSS, Lucide Icons, `react-grid-layout`
- **Testing:** Vitest (`npm test`), Next.js ESLint (`npm run lint`), TypeScript (`npm run typecheck`)
- **Primary Data Store:** Browser `localStorage` cache + Cloud Firestore synchronization (`src/lib/db.ts`)
- **Authentication:**
  - App-level passcode login & role state (`src/context/AuthContext.tsx`)
  - Firebase Auth (`ensureAuth()` in `src/lib/firebase.ts`) issuing RS256 Firebase ID tokens for Firestore and AWS Lambda API requests
- **Serverless Reporting Backend:** AWS Lambda (`courses/itm300/aws-lambda/index.mjs`, Node.js 22) behind Amazon API Gateway HTTP API, triggered both by EventBridge weekly schedules and authenticated HTTP preview requests, sending weekly digests via Amazon SES

---

## Core Application Routes (`src/app/`)

| Route | Purpose | Role Access |
| :--- | :--- | :--- |
| `/dashboard` | Customizable drag-and-drop manager metrics, open issues, vehicles in use, calendar | Manager |
| `/inspect` | Mobile QR vehicle inspection workflow, photo & signature capture, clock-in integration | Employee & Manager |
| `/return` | End-of-shift vehicle return & accountability check | Employee & Manager |
| `/pending` | Triage flagged inspection findings into tracked maintenance issues | Manager |
| `/timesheets` | Employee clock-in/out, breaks, shift correction requests, manager approval queue | Employee & Manager |
| `/training` | Modular microlearning curriculum, dual sign-off certifications, module editor | Employee & Manager |
| `/vehicles` & `/vehicles/detail` | Fleet registry, maintenance rules, observed odometer history | Manager |
| `/equipment` & `/equipment/scan` | Tool/consumable inventory, vehicle assignments, QR transfers | Employee & Manager |
| `/reports` | Compliance exports (CSV/HTML) and authenticated AWS Lambda weekly report preview | Manager |
| `/settings` | Checklist configuration, theme/appearance toggles, analytics settings | Manager |

---

## Key Architectural Invariants

1. **Always use `dbService` (`src/lib/db.ts`)**: Never write directly to `localStorage` or Cloud Firestore from page components. `dbService` handles `sanitizeForFirestore()`, local-first fallback, and dispatches the `sunny_db_update` event so mounted views stay synchronized.
2. **Static Export Compatibility**: Dynamic URLs must use query parameters compatible with GitHub Pages static hosting (e.g., `/inspect?id=...`, `/vehicles/detail?id=...`) rather than unexported dynamic path segments.
3. **Dual UI Modes**: Sunny supports both the standard Fleet OS UI and Switch Console UI (`src/components/SwitchLayoutShell.tsx`). New global navigation items should live in `src/lib/navItems.ts` so both layouts stay in sync.
