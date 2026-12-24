import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createSemesterSchema } from '@/lib/validations/phase2';
import { createSemester, listSemesters } from '@/lib/services/academics.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const semesters = await listSemesters(session.userId);
    return NextResponse.json({ semesters }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createSemesterSchema.parse(body);
    const semester = await createSemester(session.userId, parsed);
    return NextResponse.json({ semester }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
