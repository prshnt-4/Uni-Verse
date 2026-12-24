import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { createNoteSchema } from '@/lib/validations/phase2';
import { createNote, listNotes } from '@/lib/services/notes-attachments.service';

export async function GET(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const rawSubjectId = searchParams.get('subjectId');
    const rawProjectId = searchParams.get('projectId');
    const q = searchParams.get('q') || undefined;

    const subjectId = rawSubjectId ? parseUuidParam(rawSubjectId, 'subject ID') : undefined;
    const projectId = rawProjectId ? parseUuidParam(rawProjectId, 'project ID') : undefined;

    const notes = await listNotes(session.userId, { subjectId, projectId, q });
    return NextResponse.json({ notes }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = createNoteSchema.parse(body);
    const note = await createNote(session.userId, parsed);
    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
