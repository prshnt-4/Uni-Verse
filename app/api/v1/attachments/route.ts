import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { presignAttachmentSchema } from '@/lib/validations/phase2';
import { createAttachmentAndPresign } from '@/lib/services/notes-attachments.service';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = presignAttachmentSchema.parse(body);
    const result = await createAttachmentAndPresign(session.userId, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
