// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { rm } from 'fs/promises';
import path from 'path';

// Provide mutable request cookie jar for next/headers cookies()
let currentCookies = new Map<string, string>();

vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (name: string) => {
      const value = currentCookies.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      if (!value) currentCookies.delete(name);
      else currentCookies.set(name, value);
    },
  }),
}));

import { prisma } from '@/lib/db';
import { resetRateLimitsForTests } from '@/lib/rate-limit';
import { GET as healthGET } from '@/app/api/health/route';
import { POST as registerPOST } from '@/app/api/v1/auth/register/route';
import { POST as verifyPOST } from '@/app/api/v1/auth/verify-email/route';
import { POST as loginPOST } from '@/app/api/v1/auth/login/route';
import { POST as logoutPOST } from '@/app/api/v1/auth/logout/route';
import { POST as forgotPOST } from '@/app/api/v1/auth/forgot-password/route';
import { POST as resetPOST } from '@/app/api/v1/auth/reset-password/route';
import { GET as meGET } from '@/app/api/v1/me/route';
import { PATCH as profilePATCH } from '@/app/api/v1/me/profile/route';
import { PUT as skillsPUT } from '@/app/api/v1/me/skills/route';
import { GET as catalogGET } from '@/app/api/v1/catalog/route';
import { POST as presignPOST } from '@/app/api/v1/uploads/presign/route';
import { PUT as localUploadPUT } from '@/app/api/v1/uploads/local/route';
import { POST as importPOST } from '@/app/api/v1/import/local-snapshot/route';

function extractCookieValue(res: Response, cookieName: string): string | null {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return null;
  const match = setCookie.match(new RegExp(`${cookieName}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

describe('Phase 1 API & PostgreSQL Integration Suite', () => {
  const testEmail = `phase1.test.${Date.now()}@mit.edu`;
  const testUsername = `phase1user_${Date.now().toString().slice(-6)}`;
  const initialPassword = 'TestPassword123';
  const nextPassword = 'NewPassword456';
  let createdUserId = '';
  let sessionCookie = '';
  let uploadedStorageKey = '';

  beforeAll(async () => {
    await prisma.$queryRaw`SELECT 1`;
  });

  beforeEach(() => {
    resetRateLimitsForTests();
  });

  afterAll(async () => {
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    if (uploadedStorageKey) {
      const targetDir = path.resolve(
        process.cwd(),
        'public',
        'uploads',
        'avatars',
        createdUserId
      );
      await rm(targetDir, { recursive: true, force: true }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  it('returns healthy status from /api/health', async () => {
    const res = await healthGET(new Request('http://localhost:3000/api/health'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.checks.database).toBe('up');
  });

  it('rejects unauthenticated access to /api/v1/me with 401', async () => {
    currentCookies = new Map();
    const res = await meGET(new Request('http://localhost:3000/api/v1/me'));
    expect(res.status).toBe(401);
  });

  it('registers user, blocks unverified login, verifies email, and signs in', async () => {
    const regReq = new Request('http://localhost:3000/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Phase One Tester',
        email: testEmail,
        username: testUsername,
        password: initialPassword,
      }),
    });
    const regRes = await registerPOST(regReq);
    expect(regRes.status).toBe(201);
    const regBody = await regRes.json();
    createdUserId = regBody.user.id;
    expect(regBody.verificationRequired).toBe(true);
    expect(regBody.devVerificationUrl).toContain('/verify-email?token=');

    // Duplicate email rejected with 409
    const dupRes = await registerPOST(
      new Request('http://localhost:3000/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Dup',
          email: testEmail,
          username: `${testUsername}2`,
          password: initialPassword,
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Unverified login blocked with 403
    const unverifiedLogin = await loginPOST(
      new Request('http://localhost:3000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: initialPassword }),
      })
    );
    expect(unverifiedLogin.status).toBe(403);

    // Verify email token
    const token = new URL(regBody.devVerificationUrl).searchParams.get('token');
    expect(token).toBeTruthy();

    const verifyRes = await verifyPOST(
      new Request('http://localhost:3000/api/v1/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
    );
    expect(verifyRes.status).toBe(200);
    const verifyBody = await verifyRes.json();
    expect(verifyBody.verified).toBe(true);
    expect(verifyBody.user.emailVerified).toBe(true);
    // @mit.edu matches seeded MIT domain so universityVerified becomes true
    expect(verifyBody.user.universityVerified).toBe(true);

    const cookieFromVerify = extractCookieValue(verifyRes, 'universe_session');
    expect(cookieFromVerify).toBeTruthy();

    // Explicit login works and issues fresh session cookie
    const loginRes = await loginPOST(
      new Request('http://localhost:3000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: initialPassword }),
      })
    );
    expect(loginRes.status).toBe(200);
    sessionCookie = extractCookieValue(loginRes, 'universe_session') || '';
    expect(sessionCookie.length).toBeGreaterThan(20);
    currentCookies = new Map([['universe_session', sessionCookie]]);
  });

  it('rate limits repeated failed logins with 429', async () => {
    for (let i = 0; i < 10; i++) {
      const res = await loginPOST(
        new Request('http://localhost:3000/api/v1/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-forwarded-for': '198.51.100.77',
          },
          body: JSON.stringify({ email: testEmail, password: 'WrongPassword1' }),
        })
      );
      expect(res.status).toBe(401);
    }

    const blocked = await loginPOST(
      new Request('http://localhost:3000/api/v1/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.77',
        },
        body: JSON.stringify({ email: testEmail, password: 'WrongPassword1' }),
      })
    );
    expect(blocked.status).toBe(429);
  });

  it('persists onboarding profile, department validation, skills, and avatar uploads', async () => {
    currentCookies = new Map([['universe_session', sessionCookie]]);

    const catRes = await catalogGET(new Request('http://localhost:3000/api/v1/catalog'));
    expect(catRes.status).toBe(200);
    const catalog = await catRes.json();
    expect(catalog.universities.length).toBeGreaterThan(0);
    expect(catalog.skills.length).toBeGreaterThan(0);

    const mit = catalog.universities.find((u: { domain: string }) => u.domain === 'mit.edu');
    const stanford = catalog.universities.find(
      (u: { domain: string }) => u.domain === 'stanford.edu'
    );
    expect(mit).toBeTruthy();
    expect(stanford).toBeTruthy();

    // Cross-university department mismatch fails cleanly with 400
    const mismatchRes = await profilePATCH(
      new Request('http://localhost:3000/api/v1/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityId: mit.id,
          departmentId: stanford.departments[0].id,
        }),
      })
    );
    expect(mismatchRes.status).toBe(400);

    // Presign & upload local avatar
    const presignRes = await presignPOST(
      new Request('http://localhost:3000/api/v1/uploads/presign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType: 'image/png', byteSize: 12 }),
      })
    );
    expect(presignRes.status).toBe(200);
    const presign = await presignRes.json();
    uploadedStorageKey = presign.storageKey;

    const uploadRes = await localUploadPUT(
      new NextRequest(`http://localhost:3000${presign.uploadUrl}`, {
        method: 'PUT',
        body: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 1]),
      })
    );
    expect(uploadRes.status).toBe(200);

    // Tampered upload key fails with 403
    const tamperedUrl = new URL(`http://localhost:3000${presign.uploadUrl}`);
    tamperedUrl.searchParams.set('key', `avatars/${createdUserId}/tampered.png`);
    const tamperedRes = await localUploadPUT(
      new NextRequest(tamperedUrl.toString(), {
        method: 'PUT',
        body: new Uint8Array([1, 2, 3]),
      })
    );
    expect(tamperedRes.status).toBe(403);

    // Complete onboarding profile update
    const patchRes = await profilePATCH(
      new Request('http://localhost:3000/api/v1/me/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: 'Maya Updated',
          roleHeadline: 'EECS Junior',
          universityId: mit.id,
          departmentId: mit.departments[0].id,
          avatarUrl: presign.publicUrl,
          academicYear: 3,
          completeOnboarding: true,
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const patchBody = await patchRes.json();
    expect(patchBody.user.profile.fullName).toBe('Maya Updated');
    expect(patchBody.user.profile.onboardingCompleted).toBe(true);
    expect(patchBody.user.profile.avatarUrl).toBe(presign.publicUrl);

    // Update skills
    const skillsRes = await skillsPUT(
      new Request('http://localhost:3000/api/v1/me/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skills: [
            { skillId: catalog.skills[0].id, proficiency: 'advanced' },
            { skillId: catalog.skills[1].id, proficiency: 'intermediate' },
          ],
        }),
      })
    );
    expect(skillsRes.status).toBe(200);
    const skillsBody = await skillsRes.json();
    expect(skillsBody.user.skills).toHaveLength(2);
  });

  it('imports local snapshot once and prevents duplicate re-import', async () => {
    currentCookies = new Map([['universe_session', sessionCookie]]);
    const payload = {
      subjects: [{ name: 'Calculus III', code: 'MATH 301', teacher: 'Prof. Lee' }],
      tasks: [
        {
          title: 'Solve Stokes Theorem',
          category: 'Study',
          priority: 'high',
          status: 'todo',
          project: 'Academic Core',
          checklist: [{ text: 'Problem 1', completed: true }],
        },
      ],
      routines: [{ title: 'Morning Run', time: '07:00 AM', category: 'exercise', streak: 3 }],
      sessions: [
        {
          subjectName: 'Calculus III',
          topic: 'Vector Fields',
          date: '2026-10-12',
          durationMinutes: 60,
          completed: true,
        },
      ],
      schedule: [{ title: 'Lecture', category: 'class', date: '2026-10-12' }],
      deadlines: [{ title: 'Midterm', dueDate: '2026-11-01', priority: 'high' }],
    };

    const firstRes = await importPOST(
      new Request('http://localhost:3000/api/v1/import/local-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );
    expect(firstRes.status).toBe(201);
    const firstBody = await firstRes.json();
    expect(firstBody.imported.subjects).toBe(1);
    expect(firstBody.imported.tasks).toBe(1);
    expect(firstBody.imported.sessions).toBe(1);

    const duplicateRes = await importPOST(
      new Request('http://localhost:3000/api/v1/import/local-snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
    );
    expect(duplicateRes.status).toBe(409);
  });

  it('resets password, revokes existing sessions, and supports logout', async () => {
    currentCookies = new Map([['universe_session', sessionCookie]]);

    const forgotRes = await forgotPOST(
      new Request('http://localhost:3000/api/v1/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail }),
      })
    );
    expect(forgotRes.status).toBe(200);
    const forgotBody = await forgotRes.json();
    const resetToken = new URL(forgotBody.devResetUrl).searchParams.get('token');
    expect(resetToken).toBeTruthy();

    const resetRes = await resetPOST(
      new Request('http://localhost:3000/api/v1/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, password: nextPassword }),
      })
    );
    expect(resetRes.status).toBe(200);

    // Old session cookie must now be rejected (revoked)
    const staleMeRes = await meGET(new Request('http://localhost:3000/api/v1/me'));
    expect(staleMeRes.status).toBe(401);

    // Login with new password works
    const reloginRes = await loginPOST(
      new Request('http://localhost:3000/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmail, password: nextPassword }),
      })
    );
    expect(reloginRes.status).toBe(200);
    const newSessionCookie = extractCookieValue(reloginRes, 'universe_session') || '';
    currentCookies = new Map([['universe_session', newSessionCookie]]);

    const logoutRes = await logoutPOST(
      new Request('http://localhost:3000/api/v1/auth/logout', { method: 'POST' })
    );
    expect(logoutRes.status).toBe(200);

    // Session rejected after logout
    const afterLogoutMe = await meGET(new Request('http://localhost:3000/api/v1/me'));
    expect(afterLogoutMe.status).toBe(401);
  });
});
