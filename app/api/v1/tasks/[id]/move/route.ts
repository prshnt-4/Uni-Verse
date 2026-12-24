import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { moveTaskSchema } from '@/lib/validations/phase2';
import { updateTask } from '@/lib/services/tasks-projects.service';

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'task ID');
    const body = await request.json();
    const parsed = moveTaskSchema.parse(body);
    const task = await updateTask(session.userId, id, parsed);
    return NextResponse.json({ task }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
