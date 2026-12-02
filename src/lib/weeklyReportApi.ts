import { ensureAuth } from '@/lib/firebase';

export const DEFAULT_WEEKLY_REPORT_API_BASE_URL =
  'https://1s8yydgkbk.execute-api.us-east-2.amazonaws.com';

export type WeeklyReportWeekMode = 'current' | 'previous';

export interface WeeklyReportPreviewResponse {
  mode: string;
  message?: string;
  period?: {
    mode?: string;
    start?: string;
    end?: string;
    startDay?: string;
    endDay?: string;
  };
  summary?: {
    approvedHours?: number;
    pendingHours?: number;
    servicesDue?: number;
    setupGaps?: number;
  };
  diagnostics?: {
    setupGaps?: Array<{ vehicle?: string; reasons?: string }>;
    nextActions?: Array<{ title?: string; step?: string }>;
  };
}

export function getWeeklyReportApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_WEEKLY_REPORT_API_URL ||
    DEFAULT_WEEKLY_REPORT_API_BASE_URL
  ).replace(/\/+$/, '');
}

/**
 * Retrieves a verified Firebase ID token via anonymous/active Firebase Auth
 * and attaches it alongside the signed-in Sunny user ID for server-side RBAC.
 */
export async function buildWeeklyReportHeaders(sunnyUserId?: string | null): Promise<Record<string, string>> {
  const firebaseUser = await ensureAuth();
  if (!firebaseUser) {
    throw new Error('Firebase authentication is required before contacting the reporting API.');
  }
  const idToken = await firebaseUser.getIdToken();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${idToken}`,
  };
  if (sunnyUserId && sunnyUserId.trim()) {
    headers['X-Sunny-User-Id'] = sunnyUserId.trim();
  }
  return headers;
}

export async function fetchWeeklyReportPreview({
  mode = 'current',
  sendEmailTo,
  sunnyUserId,
  fetchImpl = fetch,
}: {
  mode?: WeeklyReportWeekMode;
  sendEmailTo?: string;
  sunnyUserId?: string | null;
  fetchImpl?: typeof fetch;
}): Promise<WeeklyReportPreviewResponse> {
  const baseUrl = getWeeklyReportApiBaseUrl();
  const params = new URLSearchParams({ week: mode });
  if (sendEmailTo && sendEmailTo.trim()) {
    params.set('sendEmailTo', sendEmailTo.trim());
  }

  const headers = await buildWeeklyReportHeaders(sunnyUserId);
  const response = await fetchImpl(`${baseUrl}/reports/weekly/preview?${params.toString()}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const payload = await response.json();
      if (payload?.error) detail = `${detail}: ${payload.error}`;
    } catch {
      // keep status text
    }
    throw new Error(detail);
  }

  return response.json();
}
