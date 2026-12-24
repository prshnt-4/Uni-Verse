import { NextResponse } from 'next/server';
import path from 'path';
import { unlink } from 'fs/promises';
import { requireAuth } from '@/lib/auth/session';
import { handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { hasR2Storage } from '@/lib/env';
import { deleteAttachment } from '@/lib/services/notes-attachments.service';

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'attachment ID');
    const result = await deleteAttachment(session.userId, id);

    if (!hasR2Storage() && result.storageKey) {
      const storageRoot = path.resolve(process.cwd(), 'storage');
      const targetPath = path.resolve(storageRoot, result.storageKey);
      if (targetPath.startsWith(storageRoot + path.sep)) {
        await unlink(targetPath).catch(() => undefined);
      }
    }

    return NextResponse.json({ deleted: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
