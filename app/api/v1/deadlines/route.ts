import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createDeadlineSchema } from '@/lib/validations/phase2';
import { createDeadline, listDeadlines } from '@/lib/services/study-calendar.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const deadlines = await listDeadlines(session.userId);
    return NextResponse.json({ deadlines }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createDeadlineSchema.parse(body);
    const deadline = await createDeadline(session.userId, parsed);
    return NextResponse.json({ deadline }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
