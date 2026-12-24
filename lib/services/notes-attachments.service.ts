import crypto from 'crypto';
import path from 'path';
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { prisma } from '@/lib/db';
import { env, hasR2Storage } from '@/lib/env';
import { AppError } from '@/lib/api-response';
import { signLocalUploadParams } from '@/lib/storage-provider';

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25MB

const ALLOWED_ATTACHMENT_MIMES: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'text/markdown': 'md',
  'text/plain': 'txt',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/zip': 'zip',
};

function getS3Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
}

export async function listNotes(
  userId: string,
  filter?: { subjectId?: string; projectId?: string; q?: string }
) {
  return prisma.note.findMany({
    where: {
      userId,
      ...(filter?.subjectId ? { subjectId: filter.subjectId } : {}),
      ...(filter?.projectId ? { projectId: filter.projectId } : {}),
      ...(filter?.q
        ? {
            OR: [
              { title: { contains: filter.q, mode: 'insensitive' } },
              { contentMarkdown: { contains: filter.q, mode: 'insensitive' } },
              { tags: { has: filter.q } },
            ],
          }
        : {}),
    },
    orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    include: {
      subject: { select: { id: true, name: true, code: true } },
      project: { select: { id: true, title: true } },
      attachments: { orderBy: { createdAt: 'desc' } },
    },
  });
}

export async function createNote(
  userId: string,
  input: {
    title: string;
    contentMarkdown: string;
    subjectId?: string | null;
    projectId?: string | null;
    tags: string[];
    colorTheme: string;
    isPinned: boolean;
  }
) {
  if (input.subjectId) {
    const subj = await prisma.subject.findFirst({
      where: { id: input.subjectId, userId },
      select: { id: true },
    });
    if (!subj) throw new AppError(400, 'INVALID_SUBJECT', 'Subject not found');
  }
  if (input.projectId) {
    const proj = await prisma.project.findFirst({
      where: { id: input.projectId, ownerId: userId },
      select: { id: true },
    });
    if (!proj) throw new AppError(400, 'INVALID_PROJECT', 'Project not found');
  }

  return prisma.note.create({
    data: {
      userId,
      title: input.title,
      contentMarkdown: input.contentMarkdown,
      subjectId: input.subjectId ?? null,
      projectId: input.projectId ?? null,
      tags: input.tags,
      colorTheme: input.colorTheme,
      isPinned: input.isPinned,
    },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      project: { select: { id: true, title: true } },
      attachments: true,
    },
  });
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: {
    title?: string;
    contentMarkdown?: string;
    subjectId?: string | null;
    projectId?: string | null;
    tags?: string[];
    colorTheme?: string;
    isPinned?: boolean;
  }
) {
  const existing = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found');
  }

  return prisma.note.update({
    where: { id: noteId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.contentMarkdown !== undefined
        ? { contentMarkdown: input.contentMarkdown }
        : {}),
      ...(input.subjectId !== undefined ? { subjectId: input.subjectId } : {}),
      ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
      ...(input.tags !== undefined ? { tags: input.tags } : {}),
      ...(input.colorTheme !== undefined ? { colorTheme: input.colorTheme } : {}),
      ...(input.isPinned !== undefined ? { isPinned: input.isPinned } : {}),
    },
    include: {
      subject: { select: { id: true, name: true, code: true } },
      project: { select: { id: true, title: true } },
      attachments: true,
    },
  });
}

export async function deleteNote(userId: string, noteId: string) {
  const existing = await prisma.note.findFirst({
    where: { id: noteId, userId },
  });
  if (!existing) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found');
  }
  await prisma.note.delete({ where: { id: noteId } });
  return { deleted: true };
}

async function assertTargetOwnership(
  userId: string,
  targetType: 'task' | 'note' | 'assignment' | 'subject' | 'project',
  targetId: string
) {
  if (targetType === 'task') {
    const t = await prisma.task.findFirst({ where: { id: targetId, userId }, select: { id: true } });
    if (!t) throw new AppError(404, 'TARGET_NOT_FOUND', 'Task not found');
  } else if (targetType === 'note') {
    const n = await prisma.note.findFirst({ where: { id: targetId, userId }, select: { id: true } });
    if (!n) throw new AppError(404, 'TARGET_NOT_FOUND', 'Note not found');
  } else if (targetType === 'assignment') {
    const a = await prisma.assignment.findFirst({
      where: { id: targetId, userId },
      select: { id: true },
    });
    if (!a) throw new AppError(404, 'TARGET_NOT_FOUND', 'Assignment not found');
  } else if (targetType === 'subject') {
    const s = await prisma.subject.findFirst({
      where: { id: targetId, userId },
      select: { id: true },
    });
    if (!s) throw new AppError(404, 'TARGET_NOT_FOUND', 'Subject not found');
  } else if (targetType === 'project') {
    const p = await prisma.project.findFirst({
      where: { id: targetId, ownerId: userId },
      select: { id: true },
    });
    if (!p) throw new AppError(404, 'TARGET_NOT_FOUND', 'Project not found');
  }
}

export async function createAttachmentAndPresign(
  userId: string,
  input: {
    filename: string;
    mimeType: string;
    byteSize: number;
    targetType: 'task' | 'note' | 'assignment' | 'subject' | 'project';
    targetId: string;
  }
) {
  const ext = ALLOWED_ATTACHMENT_MIMES[input.mimeType.toLowerCase()];
  if (!ext) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      'Unsupported file type. Allowed: PDF, PNG, JPG, WebP, Markdown, TXT, DOCX, ZIP'
    );
  }
  if (input.byteSize <= 0 || input.byteSize > MAX_ATTACHMENT_BYTES) {
    throw new AppError(400, 'FILE_TOO_LARGE', 'File size must be between 1B and 25MB');
  }

  await assertTargetOwnership(userId, input.targetType, input.targetId);

  const safeFilename = path.basename(input.filename).slice(0, 200) || `file.${ext}`;
  const storageKey = `attachments/${userId}/${crypto.randomUUID()}.${ext}`;

  const attachment = await prisma.attachment.create({
    data: {
      uploaderId: userId,
      originalFilename: safeFilename,
      storageKey,
      mimeType: input.mimeType.toLowerCase(),
      byteSize: input.byteSize,
      taskId: input.targetType === 'task' ? input.targetId : null,
      noteId: input.targetType === 'note' ? input.targetId : null,
      assignmentId: input.targetType === 'assignment' ? input.targetId : null,
      subjectId: input.targetType === 'subject' ? input.targetId : null,
      projectId: input.targetType === 'project' ? input.targetId : null,
    },
  });

  if (input.targetType === 'subject') {
    await prisma.subject.update({
      where: { id: input.targetId },
      data: { filesCount: { increment: 1 } },
    });
  }

  if (hasR2Storage()) {
    const client = getS3Client();
    const command = new PutObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: storageKey,
      ContentType: input.mimeType,
      ContentLength: input.byteSize,
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    return {
      mode: 'r2' as const,
      attachment,
      uploadUrl,
      method: 'PUT' as const,
      headers: { 'Content-Type': input.mimeType },
    };
  }

  const expiresUnix = Math.floor(Date.now() / 1000) + 300;
  const sig = signLocalUploadParams(storageKey, input.mimeType, userId, expiresUnix);
  const params = new URLSearchParams({
    key: storageKey,
    mime: input.mimeType,
    exp: String(expiresUnix),
    sig,
  });

  return {
    mode: 'local' as const,
    attachment,
    uploadUrl: `/api/v1/attachments/local?${params.toString()}`,
    method: 'PUT' as const,
    headers: { 'Content-Type': input.mimeType },
  };
}

export async function getAttachmentForDownload(userId: string, attachmentId: string) {
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
  });
  if (!attachment || attachment.uploaderId !== userId) {
    throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found');
  }
  if (attachment.scanStatus === 'quarantined') {
    throw new AppError(403, 'ATTACHMENT_QUARANTINED', 'File is quarantined and cannot be downloaded');
  }

  if (hasR2Storage()) {
    const client = getS3Client();
    const command = new GetObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: attachment.storageKey,
      ResponseContentDisposition: `attachment; filename="${attachment.originalFilename.replace(/"/g, '')}"`,
    });
    const signedUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    return { mode: 'redirect' as const, url: signedUrl, attachment };
  }

  return { mode: 'local' as const, attachment };
}

export async function deleteAttachment(userId: string, attachmentId: string) {
  const existing = await prisma.attachment.findUnique({
    where: { id: attachmentId },
  });
  if (!existing || existing.uploaderId !== userId) {
    throw new AppError(404, 'ATTACHMENT_NOT_FOUND', 'Attachment not found');
  }
  await prisma.attachment.delete({ where: { id: attachmentId } });
  if (existing.subjectId) {
    await prisma.subject.updateMany({
      where: { id: existing.subjectId, filesCount: { gt: 0 } },
      data: { filesCount: { decrement: 1 } },
    });
  }
  return { deleted: true, storageKey: existing.storageKey };
}
