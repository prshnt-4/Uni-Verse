import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { updateRoutineSchema } from '@/lib/validations/phase2';
import { deleteRoutine, updateRoutine } from '@/lib/services/routines-habits.service';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'routine ID');
    const body = await request.json();
    const parsed = updateRoutineSchema.parse(body);
    const routine = await updateRoutine(session.userId, id, parsed);
    return NextResponse.json({ routine }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'routine ID');
    const result = await deleteRoutine(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
