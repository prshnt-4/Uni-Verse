import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createTaskSchema } from '@/lib/validations/phase2';
import { createTask, listTasks } from '@/lib/services/tasks-projects.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || undefined;
    const rawProjectId = searchParams.get('projectId');
    const rawSubjectId = searchParams.get('subjectId');
    const q = searchParams.get('q') || undefined;

    const projectId = rawProjectId ? parseUuidParam(rawProjectId, 'project ID') : undefined;
    const subjectId = rawSubjectId ? parseUuidParam(rawSubjectId, 'subject ID') : undefined;

    const data = await listTasks(session.userId, { view, projectId, subjectId, q });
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
    const parsed = createTaskSchema.parse(body);
    const task = await createTask(session.userId, parsed);
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
