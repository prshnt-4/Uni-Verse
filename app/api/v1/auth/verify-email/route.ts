import { NextResponse } from 'next/server';
import { verifyEmailSchema, resendVerificationSchema } from '@/lib/validations/auth';
import { verifyEmailByToken, resendVerificationEmail } from '@/lib/services/auth.service';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { handleApiError, AppError } from '@/lib/api-response';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkRateLimit(`auth:verify:${ip}`, 15, 60);
    if (!rate.allowed) {
      throw new AppError(429, 'RATE_LIMIT_EXCEEDED', 'Too many verification attempts.');
    }

    const body = await request.json();
    if ('email' in body && !('token' in body)) {
      const parsed = resendVerificationSchema.parse(body);
      const result = await resendVerificationEmail(parsed.email);
      return NextResponse.json(result, { status: 200 });
    }

    const parsed = verifyEmailSchema.parse(body);
    const { user, sessionData } = await verifyEmailByToken(parsed.token, request.headers);

    const response = NextResponse.json({ verified: true, user }, { status: 200 });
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
