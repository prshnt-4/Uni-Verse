import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { toggleRoutineLog } from '@/lib/services/routines-habits.service';

export async function POST(
  request: Request,
  { params }: { params: { id: string; date: string } }
) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const routineId = parseUuidParam(params.id, 'routine ID');
    const result = await toggleRoutineLog(session.userId, routineId, params.date);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
