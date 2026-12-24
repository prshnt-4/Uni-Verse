import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/validations/auth';
import { registerUser } from '@/lib/services/auth.service';
import { handleApiError, AppError } from '@/lib/api-response';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const ip = getClientIp(request.headers);
    const rate = await checkRateLimit(`auth:register:${ip}`, 10, 60);
    if (!rate.allowed) {
      throw new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        `Too many signup attempts. Retry in ${rate.retryAfterSeconds}s.`
      );
    }

    const body = await request.json();
    const parsed = registerSchema.parse(body);
    const result = await registerUser(parsed);

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
