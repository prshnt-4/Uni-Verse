import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { updateChecklistItemSchema } from '@/lib/validations/phase2';
import { deleteChecklistItem, updateChecklistItem } from '@/lib/services/tasks-projects.service';

export async function PATCH(
  request: Request,
  { params }: { params: { id: string; itemId: string } }
) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const taskId = parseUuidParam(params.id, 'task ID');
    const itemId = parseUuidParam(params.itemId, 'checklist item ID');
    const body = await request.json();
    const parsed = updateChecklistItemSchema.parse(body);
    const item = await updateChecklistItem(session.userId, taskId, itemId, parsed);
    return NextResponse.json({ item }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string; itemId: string } }
) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const taskId = parseUuidParam(params.id, 'task ID');
    const itemId = parseUuidParam(params.itemId, 'checklist item ID');
    const result = await deleteChecklistItem(session.userId, taskId, itemId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
