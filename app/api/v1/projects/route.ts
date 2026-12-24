import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createProjectSchema } from '@/lib/validations/phase2';
import { createProject, listProjects } from '@/lib/services/tasks-projects.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const projects = await listProjects(session.userId);
    return NextResponse.json({ projects }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createProjectSchema.parse(body);
    const project = await createProject(session.userId, parsed);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
