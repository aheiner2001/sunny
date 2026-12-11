# CSE 499 Week 13: Final Reflection, Portfolio Packaging & Demo Rehearsal

## 1. Final Project Reflection

### What Worked Well
- **Dual-Hosted Static Next.js + Serverless Split**: Shipping a static export (`output: 'export'`) across both Vercel (`/`) and GitHub Pages (`/sunny`) while isolating scheduled reporting and role-verified endpoints in AWS Lambda kept infrastructure costs near zero and deployment friction low.
- **Deterministic Business Invariants**: Extracting break math (`1.75h` for `09:00–11:00` minus `15m`), Mountain Time (`America/Denver`) week boundaries (`Intl.DateTimeFormat`), and idempotent approval transitions into pure, Vitest-covered modules made regressions immediately catchable (`107` test files, `729` tests passing).
- **AI-Ready Owner Handoff**: Packaging `HANDOFF.md`, `docs/wiki/*`, `AGENTS.md`, `.github/copilot-instructions.md`, and curated WCAG-clean dashboard card swatches ensures the fleet manager can safely continue customizing the app with ChatGPT/Codex without breaking timesheet locks or UI consistency.

### Hardest Technical Challenges & Lessons
1. **Stateless Auth Across PIN Switcher + AWS Lambda**: Bridging Sunny's quick in-app employee/manager selection with real cloud security required stateless Google JWKS RS256 verification of Firebase ID tokens in Node 22 `node:crypto` plus Firestore `users` role checks (`401/403`), without breaking EventBridge cron triggers.
2. **DST-Safe Weekly Reporting Boundaries**: Mutating `process.env.TZ` is unsafe in concurrent serverless handlers; replacing it with explicit `Intl.DateTimeFormat` `America/Denver` calendar math fixed Sunday-evening UTC boundary drift.
3. **Subpath Hosting Asset Parity**: Ensuring `public/` images, sounds, and QR targets resolve identically under `/` (Vercel) and `/sunny` (GitHub Pages) required `withBasePath()` discipline and an automated post-build assertion script (`scripts/check-hosting-build.mjs`).

### Remaining Limitations (Honest Scope)
- **Per-User Cryptographic Binding**: The `X-Sunny-User-Id` header bridges Sunny's PIN/profile selector with anonymous Firebase Auth; upgrading manager accounts to dedicated Firebase Auth email/password accounts (or custom claims) would remove reliance on that header.
- **Live Cloud Proof**: After merging `dev` → `main`, capture one live `/reports` preview response and one delivered Amazon SES weekly email screenshot from the deployed environment for final `M6` acceptance evidence.

---

## 2. Resume & Interview Bullets

- **Full-Stack Fleet Operations & Cloud Platform (Next.js 14, TypeScript, Firebase, AWS Lambda/SES)**: Architected and shipped a mobile-first QR vehicle inspection, timesheet, and automated weekly reporting platform supporting role-based workflows across `107` Vitest test suites (`729` passing tests).
- **Stateless Serverless Security**: Implemented zero-dependency RS256 Firebase JWT verification via Google JWKS caching and Firestore RBAC (`401`/`403`) in AWS Lambda (Node 22), paired with CI/CD syntax and automated regression gates in GitHub Actions.
- **Timezone-Safe Reporting & Maintainability**: Eliminated DST/UTC boundary drift using deterministic `America/Denver` `Intl.DateTimeFormat` math for weekly CSV exports (`employee-hours`, `shift-details`) and authored an in-repo engineering wiki + AI handoff schema for non-technical stakeholder continuity.

---

## 3. How the Final Demo Rehearsal Works (15-Minute Dry Run + 5–7 Minute Live Flow)

### Phase A — Pre-Flight Clean State (5 Minutes Before Demo)
1. Open the **Vercel Preview** (or deployed `/sunny` production build) in an incognito/clean browser window + a phone viewport (or DevTools mobile view) so you can show real QR/mobile ergonomics.
2. Have **4 tabs ready**:
   - Tab 1: Sunny Fleet App (`/dashboard` logged in as Manager)
   - Tab 2: Sunny Fleet App (`/inspect?id=<test-vehicle>` or employee view)
   - Tab 3: Your email inbox showing a **live Amazon SES weekly report email** (with CSVs)
   - Tab 4: GitHub repo (`HANDOFF.md` + `docs/wiki/INDEX.md`) or `sunny-architecture-canvas.html`
3. In **Settings → Demo / Reset** (or using a clean test vehicle + test employee), verify you have a fresh vehicle without pending clutter so `M1`–`M5` transitions show up visibly on screen.

### Phase B — Timed Live Walkthrough (Target: 5:30–6:30)
1. **0:00–0:45 — Problem & Architecture**: Briefly show the architecture canvas (Next.js static export → Firebase Firestore/Storage + AWS API Gateway/Lambda/EventBridge/SES).
2. **0:45–1:45 — Manager Config & Custom Swatches (`M1` + Polish)**: Open `/settings`, add a unique checklist item, reload to show persistence; hop to `/dashboard`, click **Customize layout**, drag a card, and click a curated pastel swatch (`Sky Mist` / `Mint Sage`).
3. **1:45–3:00 — Employee QR Inspection & Shift (`M2`, `M4`)**: Switch to Employee, open `/inspect?id=<vehicle>`, answer checklist (flag 1 item), attach photo + signature, submit. Show `09:00–11:00` minus 15m break = `1.75 hrs`.
4. **3:00–4:15 — Pending Finding → Issue & Idempotent Approval (`M3`, `M5`, `S1`, `S2`)**: Switch to Manager → `/pending` (convert finding to 1 tracked issue) → `/timesheets` (approve `1.75 hrs` once; reload to prove no duplicate) → `/training` (show employee vs manager visibility).
5. **4:15–5:30 — Authenticated Cloud Reporting & SES Proof (`M6`, `S3`, `S4`)**: Open `/reports` → click **Preview Current Week** (point out Bearer JWT auth + Mountain Time boundaries + mileage/maintenance diagnostics) → switch to Tab 3 to show the delivered **Amazon SES email & CSVs**.
6. **5:30–6:15 — Owner Handoff & Wrap-Up**: Show `HANDOFF.md` + `docs/wiki/INDEX.md` + `729/729` passing tests, explaining how the manager can safely ask ChatGPT/Codex to make updates via PRs without breaking `main`.
