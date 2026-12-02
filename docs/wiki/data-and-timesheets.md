# Data, Timesheets, Training & Maintenance Rules

---

## 1. Firestore & Local-First Data Boundary (`src/lib/db.ts`)

- All reads/writes for `vehicles`, `equipment`, `inspections`, `issues`, `users`, checklists, and training flow through `dbService`.
- **Sanitization:** Firestore rejects `undefined` values. Always run `sanitizeForFirestore()` before writing documents.
- **Audit Integrity:** Issue status transitions must go through `dbService.updateIssueStatus()` so `IssueStatusLog` history is appended rather than overwritten.

---

## 2. Timesheets & Shift Locking (`src/lib/timesheets/`)

- **Double-Punch Guards:** `timesheetStore.transactPunch()` prevents duplicate clock-ins/outs from double-taps or offline retries using idempotent `eventId` keys.
- **Net Hours Math:** Unpaid breaks are subtracted cleanly (`09:00–11:00` with `15 min` / `900s` break = `1.75` net hours).
- **Inspection Resilience:** A clock-in network failure must never block an employee from opening and submitting a QR vehicle inspection.
- **Shift Corrections (`S2`):**
  - Pending `CorrectionRequest` documents do **not** alter approved shift hours until a manager explicitly approves them (`reviewCorrectionRequest(..., 'approve')`).
  - Approval applies once (`REQUEST_ALREADY_RESOLVED` guards against duplicate retries).
  - Rejection preserves the original shift unchanged.

---

## 3. Training & Dual Sign-Off (`src/lib/training/`)

- Assignments follow a strict dual sign-off lifecycle (`trainingDomain.ts`):
  `assigned` → trainer sign-off (`awaiting_trainee`) → trainee certification (`completed`), or `needs_retrain` when miss thresholds are exceeded.
- **Role Isolation (`S1`):** Employees see and certify only their own assignments; managers see the company-wide completion matrix (`buildTraineeLearnRows`) and can edit the curriculum.

---

## 4. Maintenance & Observed Mileage (`courses/itm300/aws-lambda/index.mjs`)

- **Calendar Without Mileage (`S3`):** `forecastMaintenance()` evaluates calendar deadlines independently—if odometer readings are missing, calendar due dates still surface as `overdue` / `due_soon`.
- **Mileage Anomaly Safeguards (`S4`):** `analyzeMileage()` deduplicates identical readings, computes observed weekly deltas (e.g. `10,000` → `10,120` = `120 mi`), and refuses to project rates (`observedMiles: null`) if odometer readings decrease or conflict.
- **Timezone Boundaries:** Weekly shift reporting uses `America/Denver` (`getPeriod()` via `Intl.DateTimeFormat`), ensuring Sunday night Mountain Time shifts count in the correct Monday–Sunday Denver week even though storage timestamps are UTC.
