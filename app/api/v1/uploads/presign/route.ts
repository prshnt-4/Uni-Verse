import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { presignAvatarSchema } from '@/lib/validations/profile';
import { createAvatarPresignedUpload } from '@/lib/storage-provider';
import { handleApiError, AppError } from '@/lib/api-response';
import { checkRateLimit } from '@/lib/rate-limit';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const rate = await checkRateLimit(`uploads:presign:${session.userId}`, 20, 60);
    if (!rate.allowed) {
      throw new AppError(429, 'RATE_LIMIT_EXCEEDED', 'Too many upload requests');
    }

    const body = await request.json();
    const parsed = presignAvatarSchema.parse(body);
    const target = await createAvatarPresignedUpload(
      session.userId,
      parsed.mimeType,
      parsed.byteSize
    );

    return NextResponse.json(target, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
