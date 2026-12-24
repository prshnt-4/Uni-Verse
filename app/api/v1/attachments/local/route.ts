import { NextResponse } from 'next/server';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';
import { requireAuth } from '@/lib/auth/session';
import { AppError, handleApiError } from '@/lib/api-response';
import { getRequestId } from '@/lib/logger';
import { verifyLocalUploadParams } from '@/lib/storage-provider';
import { MAX_ATTACHMENT_BYTES } from '@/lib/services/notes-attachments.service';

export async function PUT(request: Request) {
  const requestId = getRequestId(request.headers);
  try {
    const session = await requireAuth();
    const { searchParams } = new URL(request.url);
    const key = searchParams.get('key') || '';
    const mime = searchParams.get('mime') || '';
    const exp = Number(searchParams.get('exp') || '0');
    const sig = searchParams.get('sig') || '';

    if (
      !key.startsWith(`attachments/${session.userId}/`) ||
      key.includes('..') ||
      !verifyLocalUploadParams(key, mime, session.userId, exp, sig)
    ) {
      throw new AppError(403, 'INVALID_UPLOAD_SIGNATURE', 'Invalid or expired upload signature');
    }

    const buffer = Buffer.from(await request.arrayBuffer());
    if (buffer.length === 0 || buffer.length > MAX_ATTACHMENT_BYTES) {
      throw new AppError(400, 'INVALID_FILE_SIZE', 'File size must be between 1B and 25MB');
    }

    const storageRoot = path.resolve(process.cwd(), 'storage');
    const targetPath = path.resolve(storageRoot, key);
    if (!targetPath.startsWith(storageRoot + path.sep)) {
      throw new AppError(400, 'INVALID_STORAGE_KEY', 'Unsafe storage path');
    }

    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, buffer);

    return NextResponse.json({ uploaded: true, storageKey: key }, { status: 200 });
  } catch (error) {
    return handleApiError(error, requestId);
  }
}
