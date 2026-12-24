import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { getFullUserProfile } from '@/lib/services/profile.service';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const user = await getFullUserProfile(session.userId);
    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
