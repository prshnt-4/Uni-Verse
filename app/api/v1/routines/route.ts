import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createRoutineSchema } from '@/lib/validations/phase2';
import { createRoutine, listRoutines } from '@/lib/services/routines-habits.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const data = await listRoutines(session.userId);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createRoutineSchema.parse(body);
    const routine = await createRoutine(session.userId, parsed);
    return NextResponse.json({ routine }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
