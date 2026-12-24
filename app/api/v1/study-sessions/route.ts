import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createStudySessionSchema } from '@/lib/validations/phase2';
import { createStudySession, listStudySessions } from '@/lib/services/study-calendar.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const rawSubjectId = searchParams.get('subjectId');
    const subjectId = rawSubjectId ? parseUuidParam(rawSubjectId, 'subject ID') : undefined;
    const sessions = await listStudySessions(session.userId, subjectId);
    return NextResponse.json({ sessions }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createStudySessionSchema.parse(body);
    const studySession = await createStudySession(session.userId, parsed);
    return NextResponse.json({ session: studySession }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
