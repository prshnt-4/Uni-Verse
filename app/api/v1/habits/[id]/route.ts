import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { updateHabitSchema } from '@/lib/validations/phase2';
import { deleteHabit, updateHabit } from '@/lib/services/routines-habits.service';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'habit ID');
    const body = await request.json();
    const parsed = updateHabitSchema.parse(body);
    const habit = await updateHabit(session.userId, id, parsed);
    return NextResponse.json({ habit }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'habit ID');
    const result = await deleteHabit(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
