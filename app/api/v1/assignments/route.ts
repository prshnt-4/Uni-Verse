import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createAssignmentSchema } from '@/lib/validations/phase2';
import { createAssignment, listAssignments } from '@/lib/services/academics.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const rawSubjectId = searchParams.get('subjectId');
    const subjectId = rawSubjectId ? parseUuidParam(rawSubjectId, 'subject ID') : undefined;
    const assignments = await listAssignments(session.userId, subjectId);
    return NextResponse.json({ assignments }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createAssignmentSchema.parse(body);
    const assignment = await createAssignment(session.userId, parsed);
    return NextResponse.json({ assignment }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
