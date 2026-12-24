import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { updateStudySessionSchema } from '@/lib/validations/phase2';
import { deleteStudySession, updateStudySession } from '@/lib/services/study-calendar.service';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'study session ID');
    const body = await request.json();
    const parsed = updateStudySessionSchema.parse(body);
    const updated = await updateStudySession(session.userId, id, parsed);
    return NextResponse.json({ session: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'study session ID');
    const result = await deleteStudySession(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
