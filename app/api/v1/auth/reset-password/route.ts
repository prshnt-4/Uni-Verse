import { NextResponse } from 'next/server';
import { resetPasswordSchema } from '@/lib/validations/auth';
import { resetPasswordWithToken } from '@/lib/services/auth.service';
import { handleApiError, AppError } from '@/lib/api-response';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkRateLimit(`auth:reset:${ip}`, 10, 60);
    if (!rate.allowed) {
      throw new AppError(429, 'RATE_LIMIT_EXCEEDED', 'Too many reset attempts.');
    }

    const body = await request.json();
    const parsed = resetPasswordSchema.parse(body);
    const result = await resetPasswordWithToken(parsed.token, parsed.password);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
