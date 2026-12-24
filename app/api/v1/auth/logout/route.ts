import { NextResponse } from 'next/server';
import { logoutCurrentSession } from '@/lib/services/auth.service';
import { SESSION_COOKIE_NAME, getSessionCookieOptions } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    await logoutCurrentSession();
    const response = NextResponse.json({ success: true }, { status: 200 });
    response.cookies.set(SESSION_COOKIE_NAME, '', {
      ...getSessionCookieOptions(new Date(0)),
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
