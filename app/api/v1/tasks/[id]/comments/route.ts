import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createCommentSchema } from '@/lib/validations/phase2';
import { addTaskComment } from '@/lib/services/tasks-projects.service';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const taskId = parseUuidParam(params.id, 'task ID');
    const body = await request.json();
    const parsed = createCommentSchema.parse(body);
    const comment = await addTaskComment(session.userId, taskId, parsed.body);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
