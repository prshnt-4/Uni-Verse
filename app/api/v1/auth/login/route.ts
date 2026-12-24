import { NextResponse } from 'next/server';
import { loginSchema } from '@/lib/validations/auth';
import { loginWithPassword } from '@/lib/services/auth.service';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { handleApiError, AppError } from '@/lib/api-response';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkRateLimit(`auth:login:${ip}`, 10, 60);
    if (!rate.allowed) {
      throw new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `Too many login attempts. Retry in ${rate.retryAfterSeconds}s.`
      );
    }

    const body = await request.json();
    const parsed = loginSchema.parse(body);
    const { user, sessionData } = await loginWithPassword(parsed, request.headers);

    const response = NextResponse.json({ user }, { status: 200 });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      sessionData.rawToken,
      getSessionCookieOptions(sessionData.expiresAt)
    );
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
