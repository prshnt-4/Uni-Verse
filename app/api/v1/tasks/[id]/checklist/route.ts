import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createChecklistItemSchema } from '@/lib/validations/phase2';
import { addChecklistItem } from '@/lib/services/tasks-projects.service';

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const taskId = parseUuidParam(params.id, 'task ID');
    const body = await request.json();
    const parsed = createChecklistItemSchema.parse(body);
    const item = await addChecklistItem(session.userId, taskId, parsed.text);
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
