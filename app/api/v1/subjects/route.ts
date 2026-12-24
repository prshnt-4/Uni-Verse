import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createSubjectSchema } from '@/lib/validations/phase2';
import { createSubject, listSubjects } from '@/lib/services/academics.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const subjects = await listSubjects(session.userId);
    return NextResponse.json({ subjects }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createSubjectSchema.parse(body);
    const subject = await createSubject(session.userId, parsed);
    return NextResponse.json({ subject }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
