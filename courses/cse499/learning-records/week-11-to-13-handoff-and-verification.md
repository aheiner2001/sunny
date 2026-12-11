# CSE 499 Final Verification Matrix, Demo Script & Handoff Summary (Weeks 11–13)

> Use this record for final demo rehearsal, status report updates (`BYUISeniorProjectStatusReportSpring2026`), and course submission.

---

## 1. Requirements Verification Matrix (`M1–M6` & `S1–S4`)

| ID | Requirement | Implementation & Automated Test Evidence | Status |
| :--- | :--- | :--- | :--- |
| **M1** | Manager checklist configuration | `src/app/settings/page.tsx`, `src/lib/checklistQuestions.test.ts`, `src/lib/checklistConfig.return.test.ts` | Verified in code/tests; confirm in clean browser demo |
| **M2** | QR vehicle inspection (answers, photo, signature) | `src/app/inspect/InspectClient.tsx`, `src/lib/__tests__/inspectionSubmission.test.ts`, `src/lib/__tests__/imageUpload.test.ts` | Verified in code/tests; confirm in clean browser demo |
| **M3** | Pending finding review → 1 tracked issue | `src/app/pending/page.tsx`, `src/lib/__tests__/issueClassification.test.ts` | Verified in code/tests |
| **M4** | Employee shift recording (1.75h + clock-in failure resilience) | `src/lib/timesheets/timeCalculations.ts`, `src/app/inspect/__tests__/inspectionClockIn.test.tsx`, `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Verified in automated tests |
| **M5** | Manager hours approval idempotency | `src/lib/timesheets/timesheetService.ts`, `src/app/timesheets/__tests__/ManagerReview.test.tsx` | Verified in automated tests |
| **M6** | Scheduled weekly email & non-sending preview | `courses/itm300/aws-lambda/index.mjs` (`getPeriod`, `buildAnalytics`, `renderReport`), `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Automated CSV & Denver boundary tests passing; capture live SES inbox screenshot |
| **API Auth** | Stateless Firebase JWT validation (`401/403`) | `courses/itm300/aws-lambda/index.mjs` (`verifyFirebaseIdToken`, `authorizeManagerHttpRequest`), `src/lib/weeklyReportApi.ts`, `courses/cse499/__tests__/lambdaAuth.test.ts`, `src/lib/__tests__/weeklyReportApi.test.ts` | Verified in automated tests |
| **S1** | Training progress & role isolation | `src/lib/training/trainingDomain.ts`, `src/lib/training/trainingProgress.ts`, `src/app/training/__tests__/trainingPageActions.test.tsx`, `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Verified in automated tests |
| **S2** | Shift correction requests | `src/lib/timesheets/timesheetService.ts` (`requestCorrection`, `reviewCorrectionRequest`), `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Verified in automated tests |
| **S3** | Maintenance deadlines (calendar without mileage) | `courses/itm300/aws-lambda/index.mjs` (`forecastMaintenance`), `src/lib/__tests__/maintenanceRules.test.ts`, `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Verified in automated tests |
| **S4** | Observed vehicle mileage & anomaly guards | `courses/itm300/aws-lambda/index.mjs` (`analyzeMileage`), `courses/cse499/__tests__/s1ToS4AndReporting.test.ts` | Verified in automated tests |

---

## 2. Clean-Slate Final Demo Walkthrough (5–7 Minutes)

1. **Manager Setup (`M1`):** Open `/settings` as Manager → add a unique checklist question → reload and verify it persists.
2. **Dashboard Customization:** Open `/dashboard` → click **Customize layout** → drag/resize a card and pick a curated pastel swatch (`Sky Mist`, `Mint Sage`) showing clean contrast.
3. **Employee QR Inspection + Shift (`M2`, `M4`):** Switch/log in as Employee → scan/open `/inspect?id=<vehicle>` → complete answers, attach photo + signature, submit → verify `09:00–11:00` with 15m break = `1.75 hrs`.
4. **Pending Finding + Manager Approval (`M3`, `M5`, `S2`):** Open `/pending` → convert flagged item to an issue → open `/timesheets` → approve `1.75 hrs` once (reload to verify idempotency) and demo a shift correction request.
5. **Training Dual Sign-Off (`S1`):** Open `/training` → verify manager completion matrix vs. employee personal progress.
6. **Authenticated Lambda Report Preview & Scheduled Email (`M6`, `S3`, `S4`):** Open `/reports` → click **Preview Current Week** (sends real Firebase ID Bearer token) → show Denver period, `1.75` approved hours, mileage/maintenance diagnostics, and show the received Amazon SES email + CSV attachments.
7. **Owner Handoff (`HANDOFF.md` + `docs/wiki/`):** Highlight the in-repo mini-wiki (`docs/wiki/INDEX.md`), `AGENTS.md`, and `HANDOFF.md` enabling safe future AI-assisted maintenance by the fleet manager.

---

## 3. Ready-to-Paste Status Report Draft (Weeks 11–13)

### Week 11 Summary
- **Accomplishments:** Implemented stateless Google JWKS / RS256 Firebase ID token verification and Firestore `users` role enforcement (`401`/`403`) in `courses/itm300/aws-lambda/index.mjs`; wired frontend `buildWeeklyReportHeaders` (`ensureAuth().getIdToken()`) in `src/lib/weeklyReportApi.ts` and `/reports`; verified `S1` training dual sign-off & `S2` shift correction state isolation via automated Vitest suites.
- **Challenges:** Ensuring zero-dependency Node 22 crypto JWKS verification with key-rotation caching and preserving EventBridge cron compatibility alongside authenticated HTTP API calls.

### Week 12 Summary
- **Accomplishments:** Replaced mutating `process.env.TZ` week calculation with deterministic `Intl.DateTimeFormat` Mountain Time (`America/Denver`) boundary math in `getPeriod`; reconciled `1.75` hr shift totals and CSV attachments (`employee-hours`, `shift-details`) in `s1ToS4AndReporting.test.ts`; verified `S3` calendar maintenance deadlines without odometer data and `S4` observed mileage (`10,000` → `10,120` = `120 mi`, decreasing/duplicate guards).
- **Challenges:** Handling late-Sunday UTC timestamps that still belong to the prior Mountain Time calendar week.

### Week 13 Summary
- **Accomplishments:** Polished manager dashboard color customization to curated WCAG-accessible swatches with harmonious borders/accents (`DashboardGrid.tsx`, `dashboardGridLayout.ts`); built the owner handoff package (`HANDOFF.md`, `docs/wiki/*`, updated `AGENTS.md`, `.github/copilot-instructions.md`, and PR template) so future AI-assisted edits stay consistent; verified full `npm run check` and `node scripts/check-hosting-build.mjs`.
