import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { env } from '@/lib/env';
import { AppError } from '@/lib/api-response';
import { generateOpaqueToken, hashToken } from './tokens';
import { getClientIp } from '@/lib/rate-limit';

export const SESSION_COOKIE_NAME = 'universe_session';
const SESSION_TTL_DAYS = 30;
const SESSION_RENEW_THRESHOLD_DAYS = 15;

export function getSessionCookieOptions(expiresAt: Date) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  };
}

export async function createSession(userId: string, headers?: Headers) {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  const session = await prisma.accountSession.create({
    data: {
      userId,
      tokenHash,
      userAgent: headers?.get('user-agent')?.slice(0, 500) || null,
      ipAddress: headers ? getClientIp(headers) : null,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastActiveAt: new Date() },
  });

  return { session, rawToken, expiresAt };
}

export function setSessionCookie(rawToken: string, expiresAt: Date) {
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, getSessionCookieOptions(expiresAt));
}

export function clearSessionCookie() {
  const cookieStore = cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    ...getSessionCookieOptions(new Date(0)),
    maxAge: 0,
  });
}

export async function getCurrentSession() {
  const rawToken = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const now = new Date();

  const session = await prisma.accountSession.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          profile: {
            include: {
              university: true,
              department: true,
            },
          },
          preferences: true,
          skills: {
            include: { skill: true },
            orderBy: { displayOrder: 'asc' },
          },
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt <= now) {
    return null;
  }

  if (session.user.status !== 'active') {
    return null;
  }

  // Sliding session renewal when half the lifetime remains
  const renewThreshold = new Date(
    now.getTime() + SESSION_RENEW_THRESHOLD_DAYS * 24 * 60 * 60 * 1000
  );
  if (session.expiresAt < renewThreshold) {
    const newExpiresAt = new Date(
      now.getTime() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
    );
    await prisma.accountSession.update({
      where: { id: session.id },
      data: { expiresAt: newExpiresAt },
    });
  }

  return session;
}

export async function requireAuth() {
  const session = await getCurrentSession();
  if (!session) {
    throw new AppError(401, 'UNAUTHORIZED', 'Authentication is required');
  }
  return session;
}

export async function revokeCurrentSession() {
  const rawToken = cookies().get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await prisma.accountSession.updateMany({
      where: { tokenHash: hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  clearSessionCookie();
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.accountSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
