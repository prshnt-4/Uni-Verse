import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { updateProfileSchema } from '@/lib/validations/profile';
import { updateStudentProfile } from '@/lib/services/profile.service';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export async function PATCH(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);
    const user = await updateStudentProfile(session.userId, parsed);
    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
