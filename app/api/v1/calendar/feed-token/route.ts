import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { getOrCreateCalendarFeedToken } from '@/lib/services/study-calendar.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const token = await getOrCreateCalendarFeedToken(session.userId);
    return NextResponse.json(
      {
        token,
        feedPath: `/api/v1/calendar/feed.ics?token=${encodeURIComponent(token)}`,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
