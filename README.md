# Sunny Fleet Accountability

**Sunny Fleet** is a mobile-first fleet operations, vehicle inspection, timesheet, training, and automated weekly reporting web application built with **Next.js 14 (static export)**, **Firebase (Auth, Firestore, Storage)**, and **AWS Serverless (API Gateway, Lambda, EventBridge, SES, Secrets Manager)**.

Developed by **Aaron Heiner** as the BYU–Idaho **CSE 499 Senior Project**, Sunny Fleet includes a full owner handoff package so managers and future AI coding assistants can customize the app safely.

---

## Core Workflows

- **QR Vehicle & Equipment Inspections (`M1`, `M2`)**: Employees scan vehicle QR codes (`/inspect?id=...`) to submit customizable checklist answers, attach issue photos, and sign off. Managers configure checklist questions in `/settings`.
- **Pending Finding Review & Issue Tracking (`M3`)**: Flagged inspection items flow into `/pending` and convert cleanly into tracked maintenance issues linked to the source vehicle and inspection.
- **Timesheets, Breaks & Correction Requests (`M4`, `M5`, `S2`)**: Automatic clock-in on inspection start (resilient to clock-in failure), deterministic `1.75h` break math (`09:00–11:00` minus `15m`), idempotent manager approvals, and employee shift correction workflows.
- **Role-Isolated Training (`S1`)**: Interactive microlearning step-runner cards for employees paired with a manager completion matrix and curriculum editor in `/training`.
- **Customizable Manager Dashboard**: Drag-and-drop grid layout (`DashboardGrid.tsx`) with curated, WCAG-accessible pastel card color swatches persisted per manager account.
- **Authenticated Cloud Reporting & Weekly Digest (`M6`, `S3`, `S4`)**:
  - Live `/reports` preview sends a Firebase ID Bearer token to AWS API Gateway → Lambda (`401/403` stateless Google JWKS RS256 verification + Firestore `users` role check).
  - Scheduled EventBridge → Amazon SES weekly report computes `America/Denver` week boundaries, approved/pending hours CSVs, calendar maintenance deadlines, and observed mileage diagnostics.

---

## Architecture at a Glance

```text
Browser / Mobile (Next.js 14 Static Export on Vercel & GitHub Pages)
  ├── Firebase Auth + Firestore + Storage   (inspections, timesheets, training, users)
  └── GET /reports/weekly/preview           (Bearer Firebase JWT + X-Sunny-User-Id)
        └── AWS API Gateway (us-east-2)
              └── AWS Lambda (courses/itm300/aws-lambda/index.mjs)
                    ├── Google JWKS RS256 Token Verification + Firestore RBAC
                    ├── AWS Secrets Manager (Firebase Service Account)
                    └── Amazon SES + EventBridge (Weekly Scheduled CSV Email)
```

---

## Quick Start & Verification

```bash
npm install
npm run dev                                  # Local dev server (http://localhost:3000)
npm run check                                # tsc --noEmit + next lint + full Vitest suite
node --check courses/itm300/aws-lambda/index.mjs

# Hosting path checks (Vercel root '/' and GitHub Pages '/sunny')
NEXT_PUBLIC_BASE_PATH="" VERCEL=1 npm run build && EXPECTED_BASE_PATH="" node scripts/check-hosting-build.mjs
NEXT_PUBLIC_BASE_PATH=/sunny npm run build && EXPECTED_BASE_PATH=/sunny node scripts/check-hosting-build.mjs
```

---

## Manager Handoff, AI Guardrails & Course Docs

- **Owner & AI Editing Guide**: [HANDOFF.md](HANDOFF.md) — safe branch/PR workflow, copy-paste ChatGPT/Codex prompt, and AWS/Vercel/Firebase ownership checklist.
- **In-Repo Mini-Wiki**: [docs/wiki/INDEX.md](docs/wiki/INDEX.md) — concise architecture, UI design tokens, data/timesheet invariants, and cloud deployment rules.
- **Agent Instructions**: [AGENTS.md](AGENTS.md) & [.github/copilot-instructions.md](.github/copilot-instructions.md) — rules every AI assistant reads before editing code.
- **CSE 499 Verification & Demo Guide**: [courses/cse499/learning-records/week-11-to-13-handoff-and-verification.md](courses/cse499/learning-records/week-11-to-13-handoff-and-verification.md) & [courses/cse499/ROADMAP.md](courses/cse499/ROADMAP.md).
