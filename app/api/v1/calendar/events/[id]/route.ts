import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { updateCalendarEventSchema } from '@/lib/validations/phase2';
import { deleteCalendarEvent, updateCalendarEvent } from '@/lib/services/study-calendar.service';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'calendar event ID');
    const body = await request.json();
    const parsed = updateCalendarEventSchema.parse(body);
    const event = await updateCalendarEvent(session.userId, id, parsed);
    return NextResponse.json({ event }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'calendar event ID');
    const result = await deleteCalendarEvent(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
