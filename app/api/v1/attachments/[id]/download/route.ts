import { NextResponse } from 'next/server';
import path from 'path';
import { readFile } from 'fs/promises';
import { requireAuth } from '@/lib/auth/session';
import { AppError, handleApiError, parseUuidParam } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { getAttachmentForDownload } from '@/lib/services/notes-attachments.service';

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const id = parseUuidParam(params.id, 'attachment ID');
    const result = await getAttachmentForDownload(session.userId, id);

    if (result.mode === 'redirect') {
      return NextResponse.redirect(result.url, { status: 302 });
    }

    const storageRoot = path.resolve(process.cwd(), 'storage');
    const targetPath = path.resolve(storageRoot, result.attachment.storageKey);
    if (!targetPath.startsWith(storageRoot + path.sep)) {
      throw new AppError(400, 'INVALID_STORAGE_KEY', 'Unsafe storage path');
    }

    let fileBuffer: Buffer;
    try {
      fileBuffer = await readFile(targetPath);
    } catch {
      throw new AppError(404, 'FILE_MISSING', 'Uploaded file content not found on storage');
    }

    const safeFilename = result.attachment.originalFilename.replace(/["\r\n]/g, '');
    return new Response(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        'Content-Type': result.attachment.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${safeFilename}"`,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
