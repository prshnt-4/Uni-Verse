import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createCalendarEventSchema } from '@/lib/validations/phase2';
import { createCalendarEvent } from '@/lib/services/study-calendar.service';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createCalendarEventSchema.parse(body);
    const event = await createCalendarEvent(session.userId, parsed);
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
