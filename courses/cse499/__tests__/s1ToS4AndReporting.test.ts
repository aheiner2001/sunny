/** @vitest-environment node */
import { describe, expect, it, beforeEach, vi } from 'vitest';

vi.mock('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: class {
    send = vi.fn();
  },
  GetSecretValueCommand: class {},
}));

vi.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: class {
    send = vi.fn();
  },
  SendEmailCommand: class {},
}));

import {
  getPeriod,
  buildAnalytics,
  renderReport,
} from '../../itm300/aws-lambda/index.mjs';
import { buildTraineeLearnRows } from '../../../src/lib/training/trainingProgress';
import { applyTrainerSignOff, applyTraineeCertify } from '../../../src/lib/training/trainingDomain';
import { TimesheetService } from '../../../src/lib/timesheets/timesheetService';
import { timesheetStore } from '../../../src/lib/timesheets/timesheetStore';
import type { TrainingAssignment, TrainingItem } from '../../../src/lib/training/types';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    clear: () => map.clear(),
  };
}

describe('CSE 499 S1–S4 & Mountain Time CSV Reporting Verification', () => {
  beforeEach(() => {
    (globalThis as Record<string, unknown>).localStorage = createMemoryStorage();
  });

  it('S1: persists dual sign-off training completion across employee and manager progress views', () => {
    const item: TrainingItem = {
      id: 'item-1',
      title: 'QR Inspection & Spill Safety',
      active: true,
      order: 1,
      category: 'safety',
      deadlineType: 'within_days',
      withinDays: 10,
      retrainThreshold: 2,
      linkedQuestionIds: [],
      createdAt: '2026-11-10T15:00:00Z',
      updatedAt: '2026-11-10T15:00:00Z',
    };

    const initial: TrainingAssignment = {
      id: 'asg-1',
      itemId: 'item-1',
      traineeId: 'emp-1',
      traineeName: 'Alex',
      status: 'assigned',
      dueAt: '2026-11-20T15:00:00Z',
      missStreak: 0,
      events: [],
      createdAt: '2026-11-10T15:00:00Z',
      updatedAt: '2026-11-10T15:00:00Z',
    };

    const signedOff = applyTrainerSignOff(initial, { id: 'mgr-1', name: 'Morgan' }, '2026-11-11T16:00:00Z');
    expect(signedOff.status).toBe('awaiting_trainee');

    const completed = applyTraineeCertify(signedOff, { id: 'emp-1', name: 'Alex' }, '2026-11-11T17:00:00Z');
    expect(completed.status).toBe('completed');

    const rows = buildTraineeLearnRows({
      employees: [
        { id: 'emp-1', name: 'Alex' },
        { id: 'emp-2', name: 'Sam' },
      ],
      items: [item],
      assignments: [completed],
    });

    const alexRow = rows.find(r => r.traineeId === 'emp-1');
    const samRow = rows.find(r => r.traineeId === 'emp-2');
    expect(alexRow).toMatchObject({ completed: 1, totalSteps: 1, percentComplete: 100, headlineStatus: 'trained' });
    expect(samRow).toMatchObject({ completed: 0, totalSteps: 1, percentComplete: 0, headlineStatus: 'not_started' });
  });

  it('S2: shift correction requests keep approved hours intact while pending, preserve on reject, and apply once on approve', async () => {
    const svc = new TimesheetService();
    const actor = { id: 'mgr-1', name: 'Morgan' };

    const active = await svc.clockIn('emp-1', 'Alex', 'qr', 'evt-in-1', '2026-11-10T16:00:00.000Z');
    const pending = await svc.clockOut('emp-1', 'manual', 'evt-out-1', 900, '2026-11-10T18:00:00.000Z');
    const approved = await svc.approveShift(pending.id, actor, pending.revision);
    expect(approved.status).toBe('approved');

    // Pending correction request does NOT alter approved shift
    const req1 = await svc.requestCorrection({
      shiftId: approved.id,
      employee: { id: 'emp-1', name: 'Alex' },
      proposedStart: '2026-11-10T16:00:00.000Z',
      proposedEnd: '2026-11-10T19:00:00.000Z',
      proposedBreakSeconds: 900,
      reason: 'Forgot late finish',
      baseRevision: approved.revision,
    });
    expect(timesheetStore.getShift(approved.id)?.endAtUtc).toBe('2026-11-10T18:00:00.000Z');

    // Rejecting preserves original shift
    const rejected = await svc.reviewCorrectionRequest(req1.id, actor, 'reject', 'Denied');
    expect(rejected.status).toBe('rejected');
    expect(timesheetStore.getShift(approved.id)?.endAtUtc).toBe('2026-11-10T18:00:00.000Z');

    // Approving applies once and prevents duplicate resolution
    const req2 = await svc.requestCorrection({
      shiftId: approved.id,
      employee: { id: 'emp-1', name: 'Alex' },
      proposedStart: '2026-11-10T16:00:00.000Z',
      proposedEnd: '2026-11-10T18:30:00.000Z',
      proposedBreakSeconds: 900,
      reason: 'Verified end time',
      baseRevision: approved.revision,
    });
    const accepted = await svc.reviewCorrectionRequest(req2.id, actor, 'approve', 'Confirmed');
    expect(accepted.status).toBe('approved');
    expect(timesheetStore.getShift(approved.id)?.endAtUtc).toBe('2026-11-10T18:30:00.000Z');
    await expect(svc.reviewCorrectionRequest(req2.id, actor, 'approve', 'Retry')).rejects.toThrow('REQUEST_ALREADY_RESOLVED');
    expect(active.id).toBe(pending.id);
  });

  it('S3, S4 & Mountain Time CSV: calculates 1.75h shifts, calendar deadlines without mileage, and mileage anomalies', () => {
    // 2026-11-16T06:30:00Z is Sunday Nov 15, 2026 at 11:30 PM MST (America/Denver)
    const sundayNightDenver = new Date('2026-11-16T06:30:00.000Z');
    const period = getPeriod(sundayNightDenver, 'America/Denver', 'current');
    expect(period.startDay).toBe('2026-11-09');
    expect(period.endDay).toBe('2026-11-15');

    const now = new Date('2026-11-16T06:30:00.000Z');
    const analytics = buildAnalytics(
      {
        vehicles: [
          {
            id: 'veh-normal',
            vehicleNumber: 'Van 1',
            name: 'Ford Maverick 1',
            odometer: 10120,
            maintenance: {
              confirmed: true,
              scheduleConfirmed: true,
              source: 'Ford 2025 Owner Manual',
              rules: [
                {
                  id: 'oil',
                  title: 'Oil & Filter',
                  recurrence: 'after_service',
                  intervalMonths: 6,
                  intervalMiles: 5000,
                  baselineDate: '2026-05-01',
                  baselineOdometer: 9000,
                  confirmed: true,
                  source: 'Ford 2025 Owner Manual',
                },
              ],
            },
            maintenanceReadings: [
              { date: '2026-11-09', odometer: 10000, confirmed: true, recordedAt: '2026-11-09T16:00:00Z' },
              { date: '2026-11-13', odometer: 10120, confirmed: true, recordedAt: '2026-11-13T16:00:00Z' },
              // Duplicate reading should be deduplicated cleanly without conflict
              { date: '2026-11-13', odometer: 10120, confirmed: true, recordedAt: '2026-11-13T16:00:00Z' },
            ],
          },
          {
            id: 'veh-decreasing',
            vehicleNumber: 'Van 2',
            name: 'Ford Maverick 2',
            odometer: 10050,
            maintenanceReadings: [
              { date: '2026-11-09', odometer: 10120, confirmed: true, recordedAt: '2026-11-09T16:00:00Z' },
              { date: '2026-11-12', odometer: 10050, confirmed: true, recordedAt: '2026-11-12T16:00:00Z' },
            ],
          },
          {
            id: 'veh-no-mileage',
            vehicleNumber: 'Van 3',
            name: 'Ford Maverick 3',
            maintenance: {
              confirmed: true,
              scheduleConfirmed: true,
              source: 'Ford 2025 Owner Manual',
              rules: [
                {
                  id: 'annual',
                  title: 'Annual Brake Inspection',
                  recurrence: 'after_service',
                  intervalMonths: 6,
                  baselineDate: '2026-05-01',
                  confirmed: true,
                  source: 'Ford 2025 Owner Manual',
                },
              ],
            },
          },
        ],
        equipment: [],
        inspections: [],
        timesheet_shifts: [
          {
            id: 'shift-1',
            employeeId: 'emp-1',
            employeeName: 'Alex',
            status: 'approved',
            // 09:00–11:00 MST (16:00–18:00 UTC) with 15 min unpaid break => 1.75 hrs
            startAtUtc: '2026-11-10T16:00:00.000Z',
            endAtUtc: '2026-11-10T18:00:00.000Z',
            unpaidBreakSeconds: 900,
          },
          {
            id: 'shift-2',
            employeeId: 'emp-2',
            employeeName: 'Sam',
            status: 'pending',
            // Sunday Nov 15 10:00 PM - 11:00 PM MST (2026-11-16T05:00-06:00Z) — still in Nov 9-15 Denver week!
            startAtUtc: '2026-11-16T05:00:00.000Z',
            endAtUtc: '2026-11-16T06:00:00.000Z',
            unpaidBreakSeconds: 0,
          },
        ],
        timesheet_corrections: [],
      },
      now,
      sundayNightDenver,
      'America/Denver',
      'current'
    );

    // M6 / Mountain Time boundary shift reconciliation
    expect(analytics.totals.approved).toBeCloseTo(1.75, 5);
    expect(analytics.totals.pending).toBeCloseTo(1.0, 5);

    // S4: Observed mileage diff (10,000 -> 10,120 = 120 miles) & decreasing/missing safeguards
    const van1 = analytics.vehicleMileage.find((v: { vehicleId: string }) => v.vehicleId === 'veh-normal');
    const van2 = analytics.vehicleMileage.find((v: { vehicleId: string }) => v.vehicleId === 'veh-decreasing');
    const van3 = analytics.vehicleMileage.find((v: { vehicleId: string }) => v.vehicleId === 'veh-no-mileage');
    expect(van1?.observedMiles).toBe(120);
    expect(van1?.coverage).toMatch(/Partial observed interval/i);
    expect(van2?.observedMiles).toBeNull();
    expect(van2?.warnings.join(' ')).toMatch(/decreased/i);
    expect(van3?.observedMiles).toBeNull();

    // S3: Calendar deadline still triggers when mileage is missing
    const van3Service = analytics.maintenanceRows.find((r: { vehicle: string }) => r.vehicle === 'Van 3');
    expect(van3Service?.dueDate).toBe('2026-11-01');
    expect(van3Service?.status).toMatch(/overdue/i);

    // CSV attachments reconcile with shift totals
    const report = renderReport(analytics);
    expect(report.summary.approvedHours).toBe(1.75);
    expect(report.summary.pendingHours).toBe(1);
    const hoursCsv = report.attachments.find((a: { name: string }) => a.name.includes('employee-hours'));
    const shiftCsv = report.attachments.find((a: { name: string }) => a.name.includes('shift-details'));
    expect(hoursCsv).toBeDefined();
    expect(shiftCsv).toBeDefined();
    expect(hoursCsv!.content).toContain('Alex,1.75,0.00');
    expect(hoursCsv!.content).toContain('Sam,0.00,1.00');
    expect(shiftCsv!.content).toContain('Alex,approved');
    expect(shiftCsv!.content).toContain('1.75');
  });
});
