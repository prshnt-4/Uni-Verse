import { NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { localSnapshotImportSchema } from '@/lib/validations/profile';
import { importLocalSnapshot } from '@/lib/services/import.service';
import { handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';

export async function POST(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const body = await request.json();
    const parsed = localSnapshotImportSchema.parse(body);
    const result = await importLocalSnapshot(session.userId, parsed);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
