/** @vitest-environment node */
import { describe, expect, it, vi, beforeEach } from 'vitest';

const { getIdTokenMock, ensureAuthMock } = vi.hoisted(() => {
  const getIdTokenMock = vi.fn(async () => 'firebase-jwt-123');
  const ensureAuthMock = vi.fn(async () => ({
    uid: 'anon-1',
    getIdToken: getIdTokenMock,
  }));
  return { getIdTokenMock, ensureAuthMock };
});

vi.mock('@/lib/firebase', () => ({
  ensureAuth: ensureAuthMock,
}));

import { fetchWeeklyReportPreview, buildWeeklyReportHeaders } from '@/lib/weeklyReportApi';

describe('weeklyReportApi client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('attaches Firebase ID Bearer token and Sunny user ID header', async () => {
    const headers = await buildWeeklyReportHeaders('mgr-1');
    expect(ensureAuthMock).toHaveBeenCalledTimes(1);
    expect(getIdTokenMock).toHaveBeenCalledTimes(1);
    expect(headers).toEqual({
      Authorization: 'Bearer firebase-jwt-123',
      'X-Sunny-User-Id': 'mgr-1',
    });
  });

  it('calls /reports/weekly/preview with Authorization header and surfaces HTTP 401/403 errors', async () => {
    const okFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ mode: 'preview', summary: { approvedHours: 1.75 } }),
    })) as unknown as typeof fetch;

    const preview = await fetchWeeklyReportPreview({
      mode: 'previous',
      sunnyUserId: 'mgr-1',
      fetchImpl: okFetch,
    });
    expect(preview.summary?.approvedHours).toBe(1.75);
    expect(okFetch).toHaveBeenCalledWith(
      expect.stringContaining('/reports/weekly/preview?week=previous'),
      expect.objectContaining({
        method: 'GET',
        headers: {
          Authorization: 'Bearer firebase-jwt-123',
          'X-Sunny-User-Id': 'mgr-1',
        },
      })
    );

    const forbiddenFetch = vi.fn(async () => ({
      ok: false,
      status: 403,
      json: async () => ({ error: 'Forbidden: Manager role required.' }),
    })) as unknown as typeof fetch;

    await expect(
      fetchWeeklyReportPreview({
        mode: 'current',
        sunnyUserId: 'emp-1',
        fetchImpl: forbiddenFetch,
      })
    ).rejects.toThrow(/403.*Manager role required/i);
  });
});
