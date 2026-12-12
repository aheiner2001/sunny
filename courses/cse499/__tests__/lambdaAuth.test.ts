/** @vitest-environment node */
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { generateKeyPairSync, sign } from 'node:crypto';

vi.mock('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: class {
    send = vi.fn();
  },
  GetSecretValueCommand: class {
    constructor(input: unknown) {
      Object.assign(this, input);
    }
  },
}));

vi.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: class {
    send = vi.fn();
  },
  SendEmailCommand: class {
    constructor(input: unknown) {
      Object.assign(this, input);
    }
  },
}));

import {
  verifyFirebaseIdToken,
  authorizeManagerHttpRequest,
  clearJwksCache,
  handler,
} from '../../itm300/aws-lambda/index.mjs';

const PROJECT_ID = 'sunny-cf80c';

function createTestRsaPair(kid = 'key-1') {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const jwk = publicKey.export({ format: 'jwk' });
  return {
    kid,
    privateKey,
    jwk: { ...jwk, kid, alg: 'RS256', use: 'sig' },
  };
}

function signJwt(payload: Record<string, unknown>, privateKey: ReturnType<typeof createTestRsaPair>['privateKey'], kid = 'key-1', headerExtra: Record<string, unknown> = {}) {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid, ...headerExtra })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const unsigned = `${header}.${body}`;
  const signature = sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url');
  return `${unsigned}.${signature}`;
}

describe('Stateless Firebase JWT Verification & Manager RBAC (Week 11)', () => {
  const nowSec = 1_800_000_000;
  const key1 = createTestRsaPair('key-1');
  const key2 = createTestRsaPair('key-2');

  beforeEach(() => {
    clearJwksCache();
  });

  it('verifies a valid RS256 Firebase ID token and caches JWKS responses', async () => {
    let fetchCalls = 0;
    const mockFetch = async () => {
      fetchCalls++;
      return {
        ok: true,
        headers: new Headers({ 'cache-control': 'public, max-age=3600' }),
        json: async () => ({ keys: [key1.jwk] }),
      };
    };

    const token = signJwt(
      {
        iss: `https://securetoken.google.com/${PROJECT_ID}`,
        aud: PROJECT_ID,
        sub: 'firebase-uid-1',
        iat: nowSec - 60,
        exp: nowSec + 3600,
      },
      key1.privateKey,
      'key-1'
    );

    const claims1 = await verifyFirebaseIdToken(token, {
      projectId: PROJECT_ID,
      nowSec,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    const claims2 = await verifyFirebaseIdToken(token, {
      projectId: PROJECT_ID,
      nowSec: nowSec + 30,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(claims1.sub).toBe('firebase-uid-1');
    expect(claims2.sub).toBe('firebase-uid-1');
    expect(fetchCalls).toBe(1);
  });

  it('refreshes JWKS once on unknown kid (key rotation) and rejects forged signatures', async () => {
    let call = 0;
    const mockFetch = async () => {
      call++;
      return {
        ok: true,
        headers: new Headers({ 'cache-control': 'max-age=600' }),
        json: async () => ({ keys: call === 1 ? [key1.jwk] : [key1.jwk, key2.jwk] }),
      };
    };

    // Prime cache with key-1 only
    const token1 = signJwt(
      { iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: PROJECT_ID, sub: 'u1', iat: nowSec - 10, exp: nowSec + 300 },
      key1.privateKey,
      'key-1'
    );
    await verifyFirebaseIdToken(token1, { projectId: PROJECT_ID, nowSec, fetchImpl: mockFetch as unknown as typeof fetch });

    // Token signed with rotated key-2 forces a refresh and passes
    const token2 = signJwt(
      { iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: PROJECT_ID, sub: 'u2', iat: nowSec - 10, exp: nowSec + 300 },
      key2.privateKey,
      'key-2'
    );
    const claims2 = await verifyFirebaseIdToken(token2, { projectId: PROJECT_ID, nowSec, fetchImpl: mockFetch as unknown as typeof fetch });
    expect(claims2.sub).toBe('u2');
    expect(call).toBe(2);

    // Tampered payload fails cryptographic verification
    const parts = token2.split('.');
    const tamperedPayload = Buffer.from(
      JSON.stringify({ iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: PROJECT_ID, sub: 'attacker', iat: nowSec - 10, exp: nowSec + 300 })
    ).toString('base64url');
    await expect(
      verifyFirebaseIdToken(`${parts[0]}.${tamperedPayload}.${parts[2]}`, {
        projectId: PROJECT_ID,
        nowSec,
        fetchImpl: mockFetch as unknown as typeof fetch,
      })
    ).rejects.toThrow(/signature/i);
  });

  it('rejects expired tokens, wrong audience, or wrong issuer with 401', async () => {
    const jwksOverride = new Map([[key1.kid, key1.jwk]]) as unknown as null;
    const expired = signJwt(
      { iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: PROJECT_ID, sub: 'u1', iat: nowSec - 4000, exp: nowSec - 10 },
      key1.privateKey
    );
    const wrongAud = signJwt(
      { iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: 'other-project', sub: 'u1', iat: nowSec - 10, exp: nowSec + 300 },
      key1.privateKey
    );
    const wrongIss = signJwt(
      { iss: 'https://evil.example.com', aud: PROJECT_ID, sub: 'u1', iat: nowSec - 10, exp: nowSec + 300 },
      key1.privateKey
    );

    await expect(verifyFirebaseIdToken(expired, { projectId: PROJECT_ID, nowSec, jwksOverride })).rejects.toMatchObject({ statusCode: 401 });
    await expect(verifyFirebaseIdToken(wrongAud, { projectId: PROJECT_ID, nowSec, jwksOverride })).rejects.toMatchObject({ statusCode: 401 });
    await expect(verifyFirebaseIdToken(wrongIss, { projectId: PROJECT_ID, nowSec, jwksOverride })).rejects.toMatchObject({ statusCode: 401 });
  });

  it('enforces 401 for missing Bearer token and 403 for non-manager roles, allowing managers', async () => {
    const jwksOverride = new Map([[key1.kid, key1.jwk]]) as unknown as null;
    const validToken = signJwt(
      { iss: `https://securetoken.google.com/${PROJECT_ID}`, aud: PROJECT_ID, sub: 'anon-uid', iat: nowSec - 10, exp: nowSec + 300 },
      key1.privateKey
    );
    const firestoreUsers = [
      { id: 'emp-1', name: 'Alex', role: 'employee', status: 'active' },
      { id: 'mgr-1', name: 'Morgan', role: 'manager', status: 'active' },
    ];

    const missingRes = (await handler({
      rawPath: '/reports/weekly/preview',
      requestContext: { http: { method: 'GET' } },
      headers: {},
    })) as { statusCode: number; headers: Record<string, string> };
    expect(missingRes.statusCode).toBe(401);

    const empAuth = await authorizeManagerHttpRequest(
      { headers: { authorization: `Bearer ${validToken}`, 'x-sunny-user-id': 'emp-1' } },
      {
        projectId: PROJECT_ID,
        nowSec,
        jwksOverride,
        getServiceTokenFn: async () => 'svc-token',
        readCollectionFn: async () => firestoreUsers,
      }
    );
    expect(empAuth).toMatchObject({ ok: false, statusCode: 403 });

    const mgrAuth = await authorizeManagerHttpRequest(
      { headers: { Authorization: `Bearer ${validToken}`, 'X-Sunny-User-Id': 'mgr-1' } },
      {
        projectId: PROJECT_ID,
        nowSec,
        jwksOverride,
        getServiceTokenFn: async () => 'svc-token',
        readCollectionFn: async () => firestoreUsers,
      }
    );
    expect(mgrAuth).toMatchObject({ ok: true, role: 'manager' });

    const mgrQueryAuth = await authorizeManagerHttpRequest(
      {
        headers: { Authorization: `Bearer ${validToken}` },
        queryStringParameters: { sunnyUserId: 'mgr-1' },
      },
      {
        projectId: PROJECT_ID,
        nowSec,
        jwksOverride,
        getServiceTokenFn: async () => 'svc-token',
        readCollectionFn: async () => firestoreUsers,
      }
    );
    expect(mgrQueryAuth).toMatchObject({ ok: true, role: 'manager' });
  });

  it('preserves CORS OPTIONS preflight without requiring Authorization', async () => {
    const res = (await handler({
      rawPath: '/reports/weekly/preview',
      requestContext: { http: { method: 'OPTIONS' } },
    })) as { statusCode: number; headers: Record<string, string> };
    expect(res.statusCode).toBe(204);
    expect(res.headers['Access-Control-Allow-Headers']).toContain('Authorization');
    expect(res.headers['Access-Control-Allow-Headers']).toContain('X-Sunny-User-Id');
  });
});
