# Sunny Fleet — Owner Handoff & AI Editing Guide

Welcome to **Sunny Fleet**! This guide is for the fleet manager (or any developer / AI assistant you work with) so you can safely customize the app, keep data protected, and make clean updates using ChatGPT, Codex, GitHub, or an IDE.

---

## 1. Safe Workflow for Making Changes (Never Edit `main` Directly)

Whenever you or an AI tool (such as ChatGPT / Codex) makes changes on GitHub:

1. **Always create or use a branch** (e.g., `dev` or `feat/dashboard-tweak`) instead of committing straight to `main`.
2. **Open a Pull Request (PR)** into `main`.
3. **Wait for automatic checks to turn green:**
   - GitHub Actions runs **Hosting Safety** (`.github/workflows/hosting-safety.yml`) and builds.
   - Vercel automatically generates a **Preview URL** on the PR using your test Firebase environment.
4. **Click through the Vercel Preview URL** on your phone and desktop to confirm everything looks clean before clicking **Merge pull request**.

---

## 2. Copy-Paste Prompt for ChatGPT / Codex / AI Tools

When asking an AI to make a change to this repository, paste this at the top of your prompt:

> Before editing any files, read `AGENTS.md` and `docs/wiki/INDEX.md`, then read the matching page in `docs/wiki/`.
> Follow `docs/wiki/ui-design-rules.md` for all colors, spacing, and card styling (no neon colors, no heavy shadows, keep 8px spacing and clean contrast).
> Make changes on a new branch (never `main`), preserve all `dbService` and `timesheetStore` safeguards, run `npm run check` and the hosting build check (`EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs` after building), and update `docs/wiki/` if architecture or conventions change.

---

## 3. What's Safe to Change vs. Handle with Care

| Area | Safety Level | Notes |
| :--- | :--- | :--- |
| **Checklist questions, labels, training modules, card colors** | **Safe** | Use the Settings / Training UI in the app when possible, or curated swatches in `src/lib/dashboardGridLayout.ts`. |
| **Dashboard card order, visibility, & colors (in-app)** | **Safe** | Click **Customize layout** on `/dashboard` to drag cards, resize, toggle sections, and pick curated card colors per manager account. |
| **Page copy, icons, layout polish** | **Moderate** | Follow `docs/wiki/ui-design-rules.md` and keep `withBasePath()` on all `public/` image/sound URLs. |
| **Timesheets, punches, Firestore sync (`src/lib/db.ts`, `src/lib/timesheets/`)** | **Handle with care** | Contains double-punch locks, break math, and revision checks. Never bypass `dbService` or `timesheetStore`. |
| **AWS Lambda & Weekly Email (`courses/itm300/aws-lambda/index.mjs`)** | **Handle with care** | Enforces Firebase JWT auth (`401/403`), Mountain Time (`America/Denver`) week boundaries, and Amazon SES delivery. Always run `node --check` and Vitest tests. |

---

## 4. Infrastructure & Service Checklist (Ownership Transfer)

When taking over full operations, confirm admin access to these 4 services (never commit passwords, API private keys, or secrets into GitHub):

1. **GitHub Repository (`github.com/aheiner2001/sunny`)**
   - Collaborator/admin access + GitHub Actions secrets (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_LAMBDA_DEPLOY_ROLE_ARN`, `AWS_LAMBDA_FUNCTION_NAME`).
2. **Vercel Project**
   - Production `NEXT_PUBLIC_FIREBASE_*` env vars (Production vs. Preview test Firebase separation) and `NEXT_PUBLIC_WEEKLY_REPORT_API_URL` if API Gateway changes.
3. **Firebase Console (`sunny-cf80c` / production project)**
   - Firestore Database (`vehicles`, `equipment`, `inspections`, `issues`, `users`, `timesheet_shifts`, `timesheet_corrections`, `trainingAssignments`), Authentication, and Storage rules.
4. **AWS Console (`us-east-2`)**
   - **Lambda:** Weekly fleet report function (`courses/itm300/aws-lambda/index.mjs`) — `FIREBASE_PROJECT_ID` must match the active frontend Firebase project (`sunny-cf80c` in prod) for JWT `aud`/`iss` verification.
   - **API Gateway:** HTTP API endpoints (`/reports/weekly/preview`, `/training/gaps`) — if API Gateway CORS is enabled at the gateway layer, allow headers `Content-Type,Authorization,X-Sunny-User-Id` (`OPTIONS` handled by Lambda otherwise).
   - **EventBridge:** Weekly scheduled trigger rule
   - **Amazon SES:** Verified sender (`SES_FROM_EMAIL`) and `REPORT_RECIPIENTS` environment variables
   - **Secrets Manager:** `FIREBASE_SECRET_ARN` service account JSON for server-side Firestore reads

---

## 5. Quick Local Commands (If Running on a Laptop)

```bash
npm install
npm run dev                         # Local dev server at http://localhost:3000
npm run check                       # TypeScript + ESLint + full Vitest suite
NEXT_PUBLIC_BASE_PATH="" VERCEL=1 npm run build && EXPECTED_BASE_PATH="" node scripts/check-hosting-build.mjs
NEXT_PUBLIC_BASE_PATH=/sunny npm run build && EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs
```
